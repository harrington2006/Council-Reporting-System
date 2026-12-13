"""Moderation API tests: hiding content under a rule and reviewing appeals (story #28082)."""

from app import db
import pytest
from fastapi.testclient import TestClient
from app.main import app
from tests.helpers import auth_headers

DECISIONS = "/api/moderation/decisions"
APPEALS = "/api/moderation/appeals"
REMOVED_ISSUES = "/api/issues/removed"
MODERATION_QUEUE = "/api/moderation/queue"
COMPLIANT_REVIEWS = "/api/moderation/reviews"


@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "moderation_api.db"))
    app.dependency_overrides[db.get_db] = lambda: conn
    yield conn
    app.dependency_overrides.pop(db.get_db, None)
    conn.close()


@pytest.fixture
def client(conn):
    with TestClient(app) as test_client:
        yield test_client


def log_in(client, conn, role, email=None):
    """Return the new user's id and the headers that log in as them."""
    headers = auth_headers(conn, role, email)
    user_id = client.get("/api/users/me", headers=headers).json()["user_id"]
    return user_id, headers


@pytest.fixture
def people(client, conn):
    return {
        "author": log_in(client, conn, "resident", "author@example.com"),
        "other": log_in(client, conn, "resident", "other@example.com"),
        "mod": log_in(client, conn, "moderator", "mod@example.com"),
        "mod2": log_in(client, conn, "moderator", "mod2@example.com"),
        "admin": log_in(client, conn, "administrator"),
        "officer": log_in(client, conn, "council_officer"),
    }


def headers_of(people, name):
    return people[name][1]


@pytest.fixture
def issue(conn, people):
    author = people["author"][0]
    return db.report_issue(conn, author, "pothole", "Pothole", "Road", "CO1 1AA")


@pytest.fixture
def post(conn, people, issue):
    return db.add_post(conn, issue, people["author"][0], "concern", "Call 07700 900123")


def hide(client, people, body, who="mod"):
    return client.post(DECISIONS, json=body, headers=headers_of(people, who))


def issue_rule(issue, rule=1, reason="Shows a phone number"):
    return {"issue_id": issue, "rule_number": rule, "reason": reason}


@pytest.fixture
def decision(client, people, issue):
    return hide(client, people, issue_rule(issue)).json()["decision_id"]


@pytest.fixture
def appeal(client, people, decision):
    body = {"decision_id": decision, "reason": "It is my number"}
    response = client.post(APPEALS, json=body, headers=headers_of(people, "author"))
    return response.json()["appeal_id"]


def review(client, people, appeal_id, outcome, who="mod2"):
    body = {"outcome": outcome, "note": "Checked against rule 1"}
    return client.patch(
        f"{APPEALS}/{appeal_id}", json=body, headers=headers_of(people, who)
    )


def is_hidden(conn, issue):
    row = conn.execute("SELECT is_hidden FROM issues WHERE issue_id = ?", (issue,))
    return row.fetchone()["is_hidden"] == 1


def appeal_status(conn, appeal_id):
    row = conn.execute("SELECT status FROM appeals WHERE appeal_id = ?", (appeal_id,))
    return row.fetchone()["status"]


@pytest.mark.parametrize("who", ["mod", "admin"])
def test_moderator_hides_issue_under_a_rule(client, conn, people, issue, who):
    response = hide(client, people, issue_rule(issue), who)

    assert response.status_code == 201
    assert response.json()["decision_id"]
    assert is_hidden(conn, issue)


def test_compliant_review_leaves_queue_but_keeps_issue_public(
    client, conn, people, issue
):
    moderator_headers = headers_of(people, "mod")
    other_moderator_headers = headers_of(people, "mod2")
    queue = client.get(MODERATION_QUEUE, headers=moderator_headers)

    assert queue.status_code == 200
    assert issue in [report["issue_id"] for report in queue.json()]

    response = client.post(
        COMPLIANT_REVIEWS,
        json={"issue_id": issue},
        headers=moderator_headers,
    )

    assert response.status_code == 201

    refreshed_queue = client.get(
        MODERATION_QUEUE, headers=other_moderator_headers
    )
    public_issues = client.get("/api/issues/")

    assert refreshed_queue.status_code == 200
    assert issue not in [report["issue_id"] for report in refreshed_queue.json()]
    assert public_issues.status_code == 200
    assert issue in [report["issue_id"] for report in public_issues.json()]
    assert not is_hidden(conn, issue)


@pytest.mark.parametrize("who", ["author", "officer"])
def test_only_moderators_can_review_compliant_issues(
    client, people, issue, who
):
    headers = headers_of(people, who)

    assert client.get(MODERATION_QUEUE, headers=headers).status_code == 403
    assert (
        client.post(
            COMPLIANT_REVIEWS,
            json={"issue_id": issue},
            headers=headers,
        ).status_code
        == 403
    )


def test_compliant_review_routes_require_login(client, issue):
    assert client.get(MODERATION_QUEUE).status_code == 401
    assert (
        client.post(
            COMPLIANT_REVIEWS,
            json={"issue_id": issue},
        ).status_code
        == 401
    )


def test_moderator_hides_post(client, conn, people, post):
    body = {"post_id": post, "rule_number": 1, "reason": "Shows a phone number"}

    response = hide(client, people, body)

    assert response.status_code == 201
    row = conn.execute("SELECT is_hidden FROM posts WHERE post_id = ?", (post,))
    assert row.fetchone()["is_hidden"] == 1


@pytest.mark.parametrize("who", ["author", "other", "officer"])
def test_only_moderators_can_hide(client, conn, people, issue, who):
    response = hide(client, people, issue_rule(issue), who)

    assert response.status_code == 403
    assert not is_hidden(conn, issue)


def test_hiding_needs_login(client, issue):
    assert client.post(DECISIONS, json=issue_rule(issue)).status_code == 401


@pytest.mark.parametrize(
    "change",
    [
        {"rule_number": 0},
        {"rule_number": 5},
        {"reason": "   "},
        {"issue_id": None},
        {"post_id": 1},
    ],
)
def test_hiding_rejects_invalid_details(client, conn, people, issue, post, change):
    response = hide(client, people, {**issue_rule(issue), **change})

    assert response.status_code == 422
    assert not is_hidden(conn, issue)


def test_hiding_missing_issue_is_not_found(client, people):
    response = hide(client, people, issue_rule(999))

    assert response.status_code == 404
    assert response.json()["detail"] == "Content not found."


def test_hiding_hidden_issue_is_a_conflict(client, people, issue, decision):
    response = hide(client, people, issue_rule(issue, 2, "Second report"), "mod2")

    assert response.status_code == 409


def test_moderators_see_decisions_newest_first(client, people, issue, post, decision):
    hide(client, people, {"post_id": post, "rule_number": 4, "reason": "Rumour"})

    response = client.get(DECISIONS, headers=headers_of(people, "mod2"))

    assert response.status_code == 200
    assert [d["rule_number"] for d in response.json()] == [4, 1]


@pytest.mark.parametrize("who", ["author", "officer"])
def test_others_cannot_list_decisions(client, people, who):
    assert client.get(DECISIONS, headers=headers_of(people, who)).status_code == 403


def test_author_appeals_a_decision(client, conn, people, decision, appeal):
    row = conn.execute("SELECT * FROM appeals WHERE appeal_id = ?", (appeal,))
    saved = row.fetchone()

    assert saved["decision_id"] == decision
    assert saved["status"] == "pending"


def test_appeal_returns_created(client, people, decision):
    body = {"decision_id": decision, "reason": "It is my number"}

    response = client.post(APPEALS, json=body, headers=headers_of(people, "author"))

    assert response.status_code == 201
    assert response.json()["appeal_id"]


def test_resident_views_removed_issue_and_submits_appeal(
    client, conn, people, issue, decision
):
    response = client.get(REMOVED_ISSUES, headers=headers_of(people, "author"))

    assert response.status_code == 200
    report = response.json()[0]
    assert report["issue_id"] == issue
    assert report["issue_title"] == "Road"
    assert report["description"] == "Pothole"
    assert report["rule_number"] == 1
    assert report["moderator_comment"] == "Shows a phone number"
    assert report["appeal_id"] is None

    submission = client.post(
        APPEALS,
        json={"decision_id": decision, "reason": "This was a mistake."},
        headers=headers_of(people, "author"),
    )
    assert submission.status_code == 201

    report = client.get(
        REMOVED_ISSUES, headers=headers_of(people, "author")
    ).json()[0]
    assert report["appeal_id"] == submission.json()["appeal_id"]
    assert report["appeal_status"] == "pending"
    assert report["appeal_reason"] == "This was a mistake."
    assert conn.execute("SELECT count(*) FROM appeals").fetchone()[0] == 1


def test_resident_cannot_see_another_residents_removed_issues(
    client, people, decision
):
    response = client.get(REMOVED_ISSUES, headers=headers_of(people, "other"))

    assert response.status_code == 200
    assert response.json() == []


def test_only_residents_can_view_their_removed_issues(client, people):
    response = client.get(REMOVED_ISSUES, headers=headers_of(people, "mod"))

    assert response.status_code == 403


def test_only_the_author_can_appeal(client, people, decision):
    body = {"decision_id": decision, "reason": "Not mine but unfair"}

    response = client.post(APPEALS, json=body, headers=headers_of(people, "other"))

    assert response.status_code == 403


def test_appealing_twice_is_a_conflict(client, people, decision, appeal):
    body = {"decision_id": decision, "reason": "Again"}

    response = client.post(APPEALS, json=body, headers=headers_of(people, "author"))

    assert response.status_code == 409


def test_appealing_missing_decision_is_not_found(client, people):
    body = {"decision_id": 999, "reason": "Unfair"}

    response = client.post(APPEALS, json=body, headers=headers_of(people, "author"))

    assert response.status_code == 404
    assert response.json()["detail"] == "Decision not found."


def test_appeal_needs_a_reason(client, people, decision):
    body = {"decision_id": decision, "reason": "  "}

    response = client.post(APPEALS, json=body, headers=headers_of(people, "author"))

    assert response.status_code == 422


def test_accepting_appeal_shows_issue_again(client, conn, people, issue, appeal):
    response = review(client, people, appeal, "accepted")

    assert response.status_code == 200
    assert appeal_status(conn, appeal) == "accepted"
    assert not is_hidden(conn, issue)


@pytest.mark.parametrize("who", ["mod2", "admin"])
def test_rejecting_appeal_keeps_issue_hidden(client, conn, people, issue, appeal, who):
    response = review(client, people, appeal, "rejected", who)

    assert response.status_code == 200
    assert appeal_status(conn, appeal) == "rejected"
    assert is_hidden(conn, issue)


@pytest.mark.parametrize("who", ["mod", "author", "officer"])
def test_reviewer_must_be_another_moderator(client, conn, people, appeal, who):
    assert review(client, people, appeal, "accepted", who).status_code == 403
    assert appeal_status(conn, appeal) == "pending"


def test_reviewing_twice_is_a_conflict(client, people, appeal):
    review(client, people, appeal, "rejected")

    assert review(client, people, appeal, "accepted").status_code == 409


def test_reviewing_missing_appeal_is_not_found(client, people):
    response = review(client, people, 999, "accepted")

    assert response.status_code == 404
    assert response.json()["detail"] == "Appeal not found."


def test_review_outcome_must_be_accepted_or_rejected(client, people, appeal):
    assert review(client, people, appeal, "maybe").status_code == 422


def issue_ids_in_search(client):
    return [found["issue_id"] for found in client.get("/api/issues/").json()]


def test_hidden_issue_is_left_out_of_search(client, issue, decision):
    assert issue not in issue_ids_in_search(client)


def test_issue_returns_to_search_after_accepted_appeal(client, people, issue, appeal):
    review(client, people, appeal, "accepted")

    assert issue in issue_ids_in_search(client)


def test_hidden_post_is_left_out_of_discussion(client, people, issue, post):
    hide(client, people, {"post_id": post, "rule_number": 1, "reason": "Phone number"})

    comments = client.get(f"/api/issues/{issue}/comments").json()

    assert post not in [comment["post_id"] for comment in comments]
