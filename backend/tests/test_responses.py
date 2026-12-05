"""Council response submission API tests."""

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import app
from tests.helpers import auth_headers


@pytest.fixture
def response_api(tmp_path):
    conn = db.connect(str(tmp_path / "responses.db"))
    resident_id = db.register(
        conn, "Amira", "Khan", "amira@example.com", "pass123"
    )
    issue_id = db.report_issue(
        conn, resident_id, "Pothole", "Deep pothole", "Wivenhoe Road", "CO4 3SQ"
    )
    officer_headers = auth_headers(conn, "council_officer", "officer@example.com")
    app.dependency_overrides[db.get_db] = lambda: conn

    try:
        with TestClient(app) as client:
            yield client, conn, issue_id, officer_headers
    finally:
        app.dependency_overrides.pop(db.get_db, None)
        conn.close()


def response_payload(**overrides):
    return {
        "response": "  The pothole has been inspected.  ",
        "responsible_organisation": "  Highways Department  ",
        "next_action": "  Schedule a repair.  ",
        **overrides,
    }


def test_council_officer_response_is_saved_for_the_issue(response_api):
    client, conn, issue_id, officer_headers = response_api

    result = client.post(
        f"/api/issues/{issue_id}/responses",
        json=response_payload(),
        headers=officer_headers,
    )

    assert result.status_code == 201
    saved = result.json()
    assert saved["issue_id"] == issue_id
    assert saved["response"] == "The pothole has been inspected."
    assert saved["responsible_organisation"] == "Highways Department"
    assert saved["next_action"] == "Schedule a repair."
    assert saved["created_at"]

    row = conn.execute(
        "SELECT user_id FROM council_responses WHERE response_id = ?",
        (saved["response_id"],),
    ).fetchone()
    assert row["user_id"] == client.get(
        "/api/users/me", headers=officer_headers
    ).json()["user_id"]


@pytest.mark.parametrize(
    "field",
    ["response", "responsible_organisation", "next_action"],
)
def test_blank_response_fields_are_rejected_without_saving(response_api, field):
    client, conn, issue_id, officer_headers = response_api

    result = client.post(
        f"/api/issues/{issue_id}/responses",
        json=response_payload(**{field: "   "}),
        headers=officer_headers,
    )

    assert result.status_code == 422
    assert conn.execute("SELECT COUNT(*) FROM council_responses").fetchone()[0] == 0


def test_missing_issue_is_not_saved(response_api):
    client, conn, _, officer_headers = response_api

    result = client.post(
        "/api/issues/999/responses",
        json=response_payload(),
        headers=officer_headers,
    )

    assert result.status_code == 404
    assert conn.execute("SELECT COUNT(*) FROM council_responses").fetchone()[0] == 0


def test_only_council_officers_can_submit_responses(response_api):
    client, conn, issue_id, _ = response_api
    resident_headers = auth_headers(conn, "resident", "other@example.com")

    result = client.post(
        f"/api/issues/{issue_id}/responses",
        json=response_payload(),
        headers=resident_headers,
    )

    assert result.status_code == 403
    assert conn.execute("SELECT COUNT(*) FROM council_responses").fetchone()[0] == 0


def test_submitting_response_requires_login(response_api):
    client, conn, issue_id, _ = response_api

    result = client.post(
        f"/api/issues/{issue_id}/responses", json=response_payload()
    )

    assert result.status_code == 401
    assert conn.execute("SELECT COUNT(*) FROM council_responses").fetchone()[0] == 0
