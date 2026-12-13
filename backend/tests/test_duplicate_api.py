"""Tests for the duplicate flagging and review API (story #28018)."""

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import app
from tests.helpers import auth_headers


@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "duplicates.db"))
    app.dependency_overrides[db.get_db] = lambda: conn
    yield conn
    app.dependency_overrides.pop(db.get_db, None)
    conn.close()


@pytest.fixture
def client(conn):
    """A client logged in as a resident."""
    with TestClient(app) as test_client:
        test_client.headers.update(auth_headers(conn))
        yield test_client


@pytest.fixture
def issues(conn):
    reporter = db.register(conn, "Amira", "Khan", "amira@example.com", "pass123")
    return [
        db.report_issue(
            conn, reporter, "pothole", description, "Wivenhoe Road", "CO4 3SQ"
        )
        for description in ("Deep pothole", "Big hole")
    ]


def flag(client, issues, reason="Same pothole"):
    original, repeat = issues
    return client.post(
        "/api/duplicates/",
        json={"issue_id": repeat, "duplicate_of": original, "reason": reason},
    )


def test_resident_flags_a_possible_duplicate(client, issues):
    response = flag(client, issues)

    assert response.status_code == 201
    assert response.json()["status"] == "pending"


def test_flagging_needs_login(client, issues):
    del client.headers["Authorization"]

    assert flag(client, issues).status_code == 401


def test_flag_needs_a_reason(client, issues):
    assert flag(client, issues, reason="  ").status_code == 422


def test_issue_cannot_be_flagged_as_its_own_duplicate(client, issues):
    response = client.post(
        "/api/duplicates/",
        json={"issue_id": issues[0], "duplicate_of": issues[0], "reason": "Same"},
    )

    assert response.status_code == 422


def test_flagging_a_missing_issue_is_not_found(client, issues):
    response = client.post(
        "/api/duplicates/",
        json={"issue_id": issues[0], "duplicate_of": 999, "reason": "Same"},
    )

    assert response.status_code == 404


def test_flagging_the_same_pair_twice_is_refused(client, issues):
    flag(client, issues)

    assert flag(client, issues).status_code == 409


@pytest.mark.parametrize("role", ["moderator", "council_officer", "administrator"])
def test_staff_see_pending_flags(client, conn, issues, role):
    flag(client, issues)

    response = client.get("/api/duplicates/", headers=auth_headers(conn, role))

    assert response.status_code == 200
    assert [row["issue_id"] for row in response.json()] == [issues[1]]


def test_residents_cannot_see_the_review_queue(client, issues):
    assert client.get("/api/duplicates/").status_code == 403


def test_moderator_confirms_a_flag(client, conn, issues):
    flag_id = flag(client, issues).json()["flag_id"]
    moderator = auth_headers(conn, "moderator")

    response = client.patch(
        f"/api/duplicates/{flag_id}", json={"outcome": "confirmed"}, headers=moderator
    )

    assert response.json() == {"flag_id": flag_id, "status": "confirmed"}
    assert client.get("/api/duplicates/", headers=moderator).json() == []


def test_moderator_rejects_a_flag_without_linking_the_issues(client, conn, issues):
    flag_id = flag(client, issues).json()["flag_id"]
    moderator = auth_headers(conn, "moderator")

    response = client.patch(
        f"/api/duplicates/{flag_id}",
        json={"outcome": "rejected"},
        headers=moderator,
    )

    assert response.status_code == 200
    assert response.json() == {"flag_id": flag_id, "status": "rejected"}
    assert client.get("/api/duplicates/", headers=moderator).json() == []
    detail = client.get(f"/api/issues/{issues[0]}").json()
    assert detail["linked_issues"] == []


def test_confirmed_link_shows_on_the_issue(client, conn, issues):
    flag_id = flag(client, issues).json()["flag_id"]
    client.patch(
        f"/api/duplicates/{flag_id}",
        json={"outcome": "confirmed"},
        headers=auth_headers(conn, "moderator"),
    )

    detail = client.get(f"/api/issues/{issues[0]}").json()

    assert [(link["issue_id"], link["status"]) for link in detail["linked_issues"]] == [
        (issues[1], "confirmed")
    ]
    assert "duplicate_confirmed" in [event["type"] for event in detail["timeline"]]


def test_council_officers_cannot_review_flags(client, conn, issues):
    flag_id = flag(client, issues).json()["flag_id"]

    response = client.patch(
        f"/api/duplicates/{flag_id}",
        json={"outcome": "confirmed"},
        headers=auth_headers(conn, "council_officer"),
    )

    assert response.status_code == 403


def test_flag_is_reviewed_only_once(client, conn, issues):
    flag_id = flag(client, issues).json()["flag_id"]
    moderator = auth_headers(conn, "moderator")
    client.patch(
        f"/api/duplicates/{flag_id}", json={"outcome": "rejected"}, headers=moderator
    )

    response = client.patch(
        f"/api/duplicates/{flag_id}", json={"outcome": "confirmed"}, headers=moderator
    )

    assert response.status_code == 409
