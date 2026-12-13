"""Duplicate reports (story #28018).

Anyone signed in can flag that an issue may duplicate another one. A moderator
confirms the flag before the two issues are linked, or rejects it.
"""

import sqlite3

import pytest
from app import db


@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "duplicates.db"))
    yield conn
    conn.close()


@pytest.fixture
def people(conn):
    return {
        "resident": db.register(conn, "Amira", "Khan", "amira@example.com", "pass123"),
        "other": db.register(conn, "Ben", "Hughes", "ben@example.com", "pass123"),
        "mod": db.register(
            conn, "Maya", "Patel", "maya@example.com", "pass123", "moderator"
        ),
        "admin": db.register(
            conn, "Ada", "Wright", "ada@example.com", "pass123", "administrator"
        ),
        "officer": db.register(
            conn, "Oliver", "Grant", "oliver@example.com", "pass123", "council_officer"
        ),
    }


@pytest.fixture
def original(conn, people):
    return db.report_issue(
        conn, people["resident"], "pothole", "Deep pothole", "Wivenhoe Road", "CO4 3SQ"
    )


@pytest.fixture
def repeat(conn, people):
    return db.report_issue(
        conn, people["other"], "pothole", "Big hole", "Wivenhoe Road", "CO4 3SQ"
    )


@pytest.fixture
def flag(conn, people, original, repeat):
    return db.flag_duplicate(conn, people["other"], repeat, original, "Same pothole")


def flag_row(conn, flag_id):
    return conn.execute(
        "SELECT * FROM duplicate_flags WHERE flag_id = ?", (flag_id,)
    ).fetchone()


def test_new_flag_is_pending(conn, people, original, repeat, flag):
    row = flag_row(conn, flag)

    assert row["issue_id"] == repeat
    assert row["duplicate_of"] == original
    assert row["flagged_by"] == people["other"]
    assert row["reason"] == "Same pothole"
    assert row["status"] == "pending"
    assert row["reviewed_by"] is None


def test_pending_flags_list_both_issues(conn, people, original, repeat, flag):
    [listed] = db.list_duplicate_flags(conn)

    assert listed["flag_id"] == flag
    assert listed["flagged_by"] == "Ben Hughes"
    assert listed["issue_description"] == "Big hole"
    assert listed["original_description"] == "Deep pothole"


def test_issue_cannot_duplicate_itself(conn, people, original):
    with pytest.raises(ValueError):
        db.flag_duplicate(conn, people["resident"], original, original, "Same")


def test_cannot_flag_a_missing_issue(conn, people, original):
    with pytest.raises(db.NotFoundError):
        db.flag_duplicate(conn, people["resident"], original, 999, "Same")


def test_cannot_flag_a_hidden_issue(conn, people, original, repeat):
    db.hide_issue(conn, people["mod"], original, 1, "Shows a phone number")

    with pytest.raises(db.NotFoundError):
        db.flag_duplicate(conn, people["resident"], repeat, original, "Same")


def test_flag_needs_a_reason(conn, people, original, repeat):
    with pytest.raises(sqlite3.IntegrityError):
        db.flag_duplicate(conn, people["resident"], repeat, original, "   ")


def test_same_pair_cannot_be_flagged_twice(conn, people, original, repeat, flag):
    with pytest.raises(ValueError):
        db.flag_duplicate(conn, people["resident"], repeat, original, "Again")
    # The other way round is still the same pair.
    with pytest.raises(ValueError):
        db.flag_duplicate(conn, people["resident"], original, repeat, "Again")


def test_pair_can_be_flagged_again_after_rejection(
    conn, people, original, repeat, flag
):
    db.reject_duplicate(conn, people["mod"], flag)

    assert db.flag_duplicate(conn, people["resident"], repeat, original, "Really")


def test_moderator_confirms_a_flag(conn, people, original, repeat, flag):
    db.confirm_duplicate(conn, people["mod"], flag)

    row = flag_row(conn, flag)
    assert row["status"] == "confirmed"
    assert row["reviewed_by"] == people["mod"]
    assert row["reviewed_at"]
    assert db.list_duplicate_flags(conn) == []


def test_moderator_rejects_a_flag(conn, people, flag):
    db.reject_duplicate(conn, people["mod"], flag)

    assert flag_row(conn, flag)["status"] == "rejected"
    assert db.list_duplicate_flags(conn) == []


def test_administrator_can_review_flags(conn, people, flag):
    db.confirm_duplicate(conn, people["admin"], flag)

    assert flag_row(conn, flag)["status"] == "confirmed"


@pytest.mark.parametrize("role", ["resident", "officer"])
def test_only_moderators_review_flags(conn, people, flag, role):
    with pytest.raises(PermissionError):
        db.confirm_duplicate(conn, people[role], flag)
    assert flag_row(conn, flag)["status"] == "pending"


def test_flag_is_reviewed_only_once(conn, people, flag):
    db.confirm_duplicate(conn, people["mod"], flag)

    with pytest.raises(ValueError):
        db.reject_duplicate(conn, people["admin"], flag)


def test_cannot_review_a_missing_flag(conn, people):
    with pytest.raises(db.NotFoundError):
        db.confirm_duplicate(conn, people["mod"], 999)


def test_linked_issues_show_on_both_issues(conn, people, original, repeat, flag):
    [from_original] = db.get_linked_issues(conn, original)
    [from_repeat] = db.get_linked_issues(conn, repeat)

    assert (from_original["issue_id"], from_original["status"]) == (repeat, "pending")
    assert (from_repeat["issue_id"], from_repeat["status"]) == (original, "pending")

    db.confirm_duplicate(conn, people["mod"], flag)
    assert db.get_linked_issues(conn, original)[0]["status"] == "confirmed"


def test_rejected_flags_are_not_linked(conn, people, original, flag):
    db.reject_duplicate(conn, people["mod"], flag)

    assert db.get_linked_issues(conn, original) == []


def test_flag_and_confirmation_appear_on_the_timeline(
    conn, people, original, repeat, flag
):
    db.confirm_duplicate(conn, people["mod"], flag)

    events = [event["type"] for event in db.get_timeline(conn, repeat)]
    assert events == ["status", "duplicate_flagged", "duplicate_confirmed"]
    assert "duplicate_confirmed" in [
        event["type"] for event in db.get_timeline(conn, original)
    ]


def test_timeline_order_continues_after_a_flag(conn, people, original, repeat, flag):
    post = db.add_post(conn, repeat, people["resident"], "evidence", "Still there")

    seqs = [event["seq"] for event in db.get_timeline(conn, repeat)]
    assert seqs == sorted(seqs)
    assert len(set(seqs)) == len(seqs)
    assert post
