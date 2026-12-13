"""Issue status update API tests (story #25650)."""

import pytest
from fastapi.testclient import TestClient

from app import db
from app.main import app
from tests.helpers import auth_headers


@pytest.fixture
def status_api(tmp_path):
    conn = db.connect(str(tmp_path / "status.db"))
    resident_id = db.register(
        conn, "Amira", "Khan", "amira@example.com", "pass123"
    )
    issue_id = db.report_issue(
        conn, resident_id, "Pothole", "Deep pothole", "Wivenhoe Road", "CO4 3SQ"
    )
    app.dependency_overrides[db.get_db] = lambda: conn

    try:
        with TestClient(app) as client:
            yield client, conn, issue_id
    finally:
        app.dependency_overrides.pop(db.get_db, None)
        conn.close()


def current_status(conn, issue_id):
    return conn.execute(
        "SELECT status FROM issues WHERE issue_id = ?", (issue_id,)
    ).fetchone()["status"]


def test_council_officer_updates_status_and_it_goes_on_the_timeline(status_api):
    client, conn, issue_id = status_api
    officer = auth_headers(conn, "council_officer", "officer@example.com")

    result = client.patch(
        f"/api/issues/{issue_id}", json={"status": "in_progress"}, headers=officer
    )

    assert result.status_code == 200
    assert result.json() == {"issue_id": issue_id, "status": "in_progress"}
    assert current_status(conn, issue_id) == "in_progress"

    latest = client.get(f"/api/issues/{issue_id}/timeline").json()[-1]
    assert latest["type"] == "status"
    assert latest["detail"] == "reported -> in_progress"
    assert latest["role"] == "council_officer"


def test_resident_cannot_update_status(status_api):
    client, conn, issue_id = status_api
    resident = auth_headers(conn, "resident", "resident@example.com")

    result = client.patch(
        f"/api/issues/{issue_id}", json={"status": "closed"}, headers=resident
    )

    assert result.status_code == 403
    assert current_status(conn, issue_id) == "reported"


def test_status_update_needs_login(status_api):
    client, conn, issue_id = status_api

    result = client.patch(f"/api/issues/{issue_id}", json={"status": "closed"})

    assert result.status_code == 401
    assert current_status(conn, issue_id) == "reported"


def test_status_update_for_unknown_issue_is_not_found(status_api):
    client, conn, _ = status_api
    officer = auth_headers(conn, "council_officer", "officer@example.com")

    result = client.patch(
        "/api/issues/9999", json={"status": "closed"}, headers=officer
    )

    assert result.status_code == 404


def test_invalid_status_is_rejected_without_recording_it(status_api):
    client, conn, issue_id = status_api
    officer = auth_headers(conn, "council_officer", "officer@example.com")
    timeline_before = client.get(f"/api/issues/{issue_id}/timeline").json()

    result = client.patch(
        f"/api/issues/{issue_id}", json={"status": "fixed"}, headers=officer
    )

    assert result.status_code == 422
    assert current_status(conn, issue_id) == "reported"
    assert client.get(f"/api/issues/{issue_id}/timeline").json() == timeline_before
