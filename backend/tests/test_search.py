"""Search API tests"""

from app import db
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app


@pytest.fixture
def client(tmp_path):
    """Use a temporary database with two different reports."""
    conn = db.connect(str(tmp_path / "search.db"))
    try:
        resident = db.register(
            conn, "Test", "Resident", "test@example.com", "test-password"
        )
        db.report_issue(
            conn,
            resident,
            "Pothole",
            "Deep pothole by the bus stop",
            "Example Road",
            "CO1 1AA",
        )
        db.report_issue(
            conn,
            resident,
            "Lighting",
            "Broken streetlight near the park",
            "Example Road",
            "CO1 1AA",
        )

        # Replace the normal database connection only while this test runs.
        app.dependency_overrides[db.get_db] = lambda: conn
        with TestClient(app) as test_client:
            yield test_client
    finally:
        app.dependency_overrides.pop(db.get_db, None)
        conn.close()


def test_search_returns_only_matching_reports(client):
    response = client.get("/api/issues/", params={"keyword": "pothole"})

    assert response.status_code == 200
    reports = response.json()
    assert len(reports) == 1
    assert reports[0]["description"] == "Deep pothole by the bus stop"


def test_search_returns_empty_list_when_nothing_matches(client):
    response = client.get("/api/issues/", params={"keyword": "graffiti"})

    assert response.status_code == 200
    assert response.json() == []
