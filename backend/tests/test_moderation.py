"""Moderation decisions and appeals (story #28082).

A moderator hides an issue or post under one of the published rules and
records a reason. The author can appeal once, and a different moderator
accepts the appeal (the content is restored) or rejects it.
"""

import sqlite3

import pytest
from app import db


@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "moderation.db"))
    yield conn
    conn.close()


@pytest.fixture
def people(conn):
    return {
        "author": db.register(conn, "Amira", "Khan", "amira@example.com", "pass123"),
        "other": db.register(conn, "Ben", "Hughes", "ben@example.com", "pass123"),
        "mod": db.register(
            conn, "Maya", "Patel", "maya@example.com", "pass123", "moderator"
        ),
        "mod2": db.register(
            conn, "Sam", "Lee", "sam@example.com", "pass123", "moderator"
        ),
        "admin": db.register(
            conn, "Ada", "Wright", "ada@example.com", "pass123", "administrator"
        ),
    }


@pytest.fixture
def issue(conn, people):
    return db.report_issue(
        conn, people["author"], "Pothole", "Deep pothole", "Wivenhoe Road", "CO4 3SQ"
    )


@pytest.fixture
def post(conn, people, issue):
    return db.add_post(conn, issue, people["author"], "concern", "Call 07700 900123")


@pytest.fixture
def hidden_issue(conn, people, issue):
    return db.hide_issue(conn, people["mod"], issue, 1, "Shows a phone number")


@pytest.fixture
def appeal(conn, people, hidden_issue):
    return db.appeal_decision(conn, people["author"], hidden_issue, "It is my number")


def is_hidden(conn, table, key, row_id):
    return conn.execute(
        f"SELECT is_hidden FROM {table} WHERE {key} = ?", (row_id,)
    ).fetchone()[0]


def appeal_row(conn, appeal_id):
    return conn.execute(
        "SELECT * FROM appeals WHERE appeal_id = ?", (appeal_id,)
    ).fetchone()


def columns(conn, table):
    return {row["name"] for row in conn.execute(f"PRAGMA table_info({table})")}


def test_new_issues_and_posts_are_visible(conn, issue, post):
    assert is_hidden(conn, "issues", "issue_id", issue) == 0
    assert is_hidden(conn, "posts", "post_id", post) == 0


def test_moderator_hides_issue_under_a_rule(conn, people, issue, hidden_issue):
    row = conn.execute(
        "SELECT * FROM moderation_decisions WHERE decision_id = ?", (hidden_issue,)
    ).fetchone()

    assert (row["issue_id"], row["post_id"]) == (issue, None)
    assert (row["moderator_id"], row["rule_number"]) == (people["mod"], 1)
    assert row["reason"] == "Shows a phone number"
    assert is_hidden(conn, "issues", "issue_id", issue) == 1


def test_moderator_hides_post_but_not_its_issue(conn, people, issue, post):
    decision = db.hide_post(conn, people["mod"], post, 1, "Shows a phone number")

    row = conn.execute(
        "SELECT issue_id, post_id FROM moderation_decisions WHERE decision_id = ?",
        (decision,),
    ).fetchone()
    assert (row["issue_id"], row["post_id"]) == (None, post)
    assert is_hidden(conn, "posts", "post_id", post) == 1
    assert is_hidden(conn, "issues", "issue_id", issue) == 0


def test_administrator_can_hide_content(conn, people, issue):
    db.hide_issue(conn, people["admin"], issue, 2, "Pretends to be a councillor")

    assert is_hidden(conn, "issues", "issue_id", issue) == 1


@pytest.mark.parametrize("role", ["other", "author"])
def test_residents_cannot_hide_content(conn, people, issue, post, role):
    with pytest.raises(PermissionError):
        db.hide_issue(conn, people[role], issue, 1, "Reason")
    with pytest.raises(PermissionError):
        db.hide_post(conn, people[role], post, 1, "Reason")

    assert is_hidden(conn, "issues", "issue_id", issue) == 0


def test_council_officer_cannot_hide_content(conn, people, issue):
    officer = db.register(
        conn, "Oli", "Grant", "oli@example.com", "pass123", "council_officer"
    )

    with pytest.raises(PermissionError):
        db.hide_issue(conn, officer, issue, 1, "Reason")


def test_unknown_user_cannot_hide_content(conn, issue):
    with pytest.raises(PermissionError):
        db.hide_issue(conn, 999, issue, 1, "Reason")


@pytest.mark.parametrize("reason", ["", "   "])
def test_decision_needs_a_reason(conn, people, issue, reason):
    with pytest.raises(sqlite3.IntegrityError):
        db.hide_issue(conn, people["mod"], issue, 1, reason)

    assert is_hidden(conn, "issues", "issue_id", issue) == 0


@pytest.mark.parametrize("rule", [0, 5])
def test_decision_must_cite_a_published_rule(conn, people, issue, rule):
    with pytest.raises(sqlite3.IntegrityError):
        db.hide_issue(conn, people["mod"], issue, rule, "Reason")

    assert is_hidden(conn, "issues", "issue_id", issue) == 0


@pytest.mark.parametrize("rule", [1, 4])
def test_first_and_last_rules_are_accepted(conn, people, issue, rule):
    db.hide_issue(conn, people["mod"], issue, rule, "Reason")

    assert is_hidden(conn, "issues", "issue_id", issue) == 1


def test_cannot_hide_missing_issue_or_post(conn, people):
    with pytest.raises(ValueError):
        db.hide_issue(conn, people["mod"], 999, 1, "Reason")
    with pytest.raises(ValueError):
        db.hide_post(conn, people["mod"], 999, 1, "Reason")

    assert conn.execute("SELECT count(*) FROM moderation_decisions").fetchone()[0] == 0


def test_decision_history_is_newest_first(conn, people, issue, post):
    db.hide_issue(conn, people["mod"], issue, 1, "First")
    db.hide_post(conn, people["mod"], post, 4, "Second")

    history = db.list_decisions(conn)

    assert [(d["rule_number"], d["reason"]) for d in history] == [
        (4, "Second"),
        (1, "First"),
    ]


def test_decision_history_is_empty_at_first(conn):
    assert db.list_decisions(conn) == []


def test_author_appeals_a_decision(conn, issue, hidden_issue, appeal):
    row = appeal_row(conn, appeal)

    assert (row["decision_id"], row["issue_id"]) == (hidden_issue, issue)
    assert row["reason"] == "It is my number"
    assert row["status"] == "pending"
    assert row["reviewed_by"] is None


def test_author_appeals_a_hidden_post(conn, people, issue, post):
    decision = db.hide_post(conn, people["mod"], post, 1, "Shows a phone number")

    appeal = db.appeal_decision(conn, people["author"], decision, "It is my number")

    assert appeal_row(conn, appeal)["issue_id"] == issue


def test_only_the_author_can_appeal(conn, people, hidden_issue):
    with pytest.raises(PermissionError):
        db.appeal_decision(conn, people["other"], hidden_issue, "Unfair")


def test_only_one_appeal_per_decision(conn, people, hidden_issue, appeal):
    with pytest.raises(sqlite3.IntegrityError):
        db.appeal_decision(conn, people["author"], hidden_issue, "Second try")


def test_cannot_appeal_missing_decision(conn, people):
    with pytest.raises(ValueError):
        db.appeal_decision(conn, people["author"], 999, "Reason")


def test_accepted_appeal_restores_the_issue(conn, people, issue, appeal):
    db.accept_appeal(conn, people["mod2"], appeal, "Fair point, restored")

    row = appeal_row(conn, appeal)
    assert row["status"] == "accepted"
    assert row["reviewed_by"] == people["mod2"]
    assert row["outcome_note"] == "Fair point, restored"
    assert row["reviewed_at"] is not None
    assert is_hidden(conn, "issues", "issue_id", issue) == 0


def test_accepted_appeal_restores_the_post(conn, people, post):
    decision = db.hide_post(conn, people["mod"], post, 1, "Shows a phone number")
    appeal = db.appeal_decision(conn, people["author"], decision, "It is my number")

    db.accept_appeal(conn, people["mod2"], appeal, "Restored")

    assert is_hidden(conn, "posts", "post_id", post) == 0


def test_rejected_appeal_keeps_the_issue_hidden(conn, people, issue, appeal):
    db.reject_appeal(conn, people["mod2"], appeal, "Rule 1 still applies")

    row = appeal_row(conn, appeal)
    assert row["status"] == "rejected"
    assert row["reviewed_by"] == people["mod2"]
    assert row["outcome_note"] == "Rule 1 still applies"
    assert is_hidden(conn, "issues", "issue_id", issue) == 1


def test_administrator_can_review_appeals(conn, people, appeal):
    db.reject_appeal(conn, people["admin"], appeal, "Upheld")

    assert appeal_row(conn, appeal)["status"] == "rejected"


def test_moderator_cannot_review_own_decision(conn, people, appeal):
    with pytest.raises(PermissionError):
        db.accept_appeal(conn, people["mod"], appeal, "Changed my mind")
    with pytest.raises(PermissionError):
        db.reject_appeal(conn, people["mod"], appeal, "Still right")

    assert appeal_row(conn, appeal)["status"] == "pending"


def test_resident_cannot_review_appeals(conn, people, appeal):
    with pytest.raises(PermissionError):
        db.accept_appeal(conn, people["other"], appeal, "Looks fine")

    assert appeal_row(conn, appeal)["status"] == "pending"


def test_appeal_is_reviewed_only_once(conn, people, issue, appeal):
    db.reject_appeal(conn, people["mod2"], appeal, "Rule 1 still applies")

    with pytest.raises(ValueError):
        db.accept_appeal(conn, people["admin"], appeal, "Overruling")

    assert is_hidden(conn, "issues", "issue_id", issue) == 1


def test_cannot_review_missing_appeal(conn, people):
    with pytest.raises(ValueError):
        db.accept_appeal(conn, people["mod2"], 999, "Note")


def test_old_database_gets_the_new_columns(tmp_path):
    path = str(tmp_path / "old.db")
    old = sqlite3.connect(path)
    old.executescript(
        """
        CREATE TABLE issues (issue_id INTEGER PRIMARY KEY, description TEXT);
        CREATE TABLE posts (post_id INTEGER PRIMARY KEY, text TEXT);
        CREATE TABLE appeals (appeal_id INTEGER PRIMARY KEY, reason TEXT);
        """
    )
    old.close()

    conn = db.connect(path)

    assert "is_hidden" in columns(conn, "issues")
    assert "is_hidden" in columns(conn, "posts")
    assert {"decision_id", "reviewed_by", "outcome_note", "reviewed_at"} <= columns(
        conn, "appeals"
    )
    conn.close()


def test_reconnecting_to_an_upgraded_database_works(tmp_path):
    path = str(tmp_path / "again.db")
    db.connect(path).close()

    conn = db.connect(path)

    assert "is_hidden" in columns(conn, "issues")
    conn.close()


def test_hiding_already_hidden_issue_is_refused(conn, people, hidden_issue):
    with pytest.raises(ValueError):
        db.hide_issue(conn, people["mod2"], hidden_issue, 2, "Second report")
    assert len(db.list_decisions(conn)) == 1


def test_old_appeal_without_decision_cannot_be_reviewed(conn, people, issue):
    old_appeal = db.create_appeal(conn, people["author"], issue, "Old style appeal")
    with pytest.raises(ValueError):
        db.accept_appeal(conn, people["mod"], old_appeal, "Restored")


def test_upgrade_keeps_existing_rows(tmp_path):
    path = tmp_path / "old_rows.db"
    old = sqlite3.connect(path)
    old.executescript("""
        CREATE TABLE issues (issue_id INTEGER PRIMARY KEY, title TEXT);
        CREATE TABLE posts (post_id INTEGER PRIMARY KEY, body TEXT);
        CREATE TABLE appeals (appeal_id INTEGER PRIMARY KEY, reason TEXT);
        INSERT INTO issues (title) VALUES ('Pothole');
        INSERT INTO appeals (reason) VALUES ('first'), ('second');
    """)
    old.commit()
    old.close()
    upgraded = db.connect(path)
    assert upgraded.execute("SELECT is_hidden FROM issues").fetchone()[0] == 0
    assert upgraded.execute("SELECT count(*) FROM appeals").fetchone()[0] == 2
    upgraded.close()
