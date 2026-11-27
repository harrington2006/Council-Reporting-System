"""Tests for issue reporting API."""
from app import db
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app


@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "issues.db"))
    app.dependency_overrides[db.get_db] = lambda: conn
    yield conn
    app.dependency_overrides.pop(db.get_db, None)
    conn.close()


@pytest.fixture
def client(conn):
    with TestClient(app) as test_client:
        yield test_client


def payload(**overrides):
    data = {
        "category": "pothole",
        "street_name": "Wivenhoe Road",
        "postcode": "CO4 3SQ",
        "description": "A deep pothole near the bus stop.",
        "desired_outcome": "Please repair the road surface.",
    }
    return {**data, **overrides}


def test_issue_is_created_and_linked_to_demo_resident(client, conn):
    response = client.post("/api/issues/", data=payload())
    assert response.status_code == 201
    issue = response.json()
    assert issue["issue_id"] > 0
    assert issue["status"] == "reported"
    assert issue["category"] == "pothole"
    assert issue["desired_outcome"] == "Please repair the road surface."
    user = conn.execute(
        "SELECT account_type FROM users WHERE user_id = ?", (issue["user_id"],)
    ).fetchone()
    assert user["account_type"] == "resident"


def test_issue_creates_initial_status_history(client, conn):
    response = client.post("/api/issues/", data=payload())
    issue_id = response.json()["issue_id"]
    history = conn.execute(
        "SELECT new_status FROM status_history WHERE issue_id = ?", (issue_id,)
    ).fetchall()
    assert [row["new_status"] for row in history] == ["reported"]


def test_missing_required_field_is_rejected(client, conn):
    data = payload()
    del data["desired_outcome"]
    response = client.post("/api/issues/", data=data)
    assert response.status_code == 422
    assert conn.execute("SELECT count(*) FROM issues").fetchone()[0] == 0


def test_invalid_category_is_rejected(client, conn):
    response = client.post("/api/issues/", data=payload(category="made-up"))
    assert response.status_code == 422
    assert conn.execute("SELECT count(*) FROM issues").fetchone()[0] == 0


def test_issues_can_be_filtered_by_category_and_status(client, conn):
    first = client.post("/api/issues/", data=payload(category="pothole")).json()
    second = client.post(
        "/api/issues/",
        data=payload(category="litter", description="Loose rubbish by the park."),
    ).json()
    officer_id = db.register(
        conn,
        "Demo",
        "Officer",
        "demo.officer@example.com",
        "unused",
        "council_officer",
    )
    db.update_status(conn, second["issue_id"], officer_id, "in_progress")

    potholes = client.get("/api/issues/", params={"category": "pothole"})
    in_progress = client.get("/api/issues/", params={"status": "in_progress"})

    assert potholes.status_code == 200
    assert [issue["issue_id"] for issue in potholes.json()] == [first["issue_id"]]
    assert in_progress.status_code == 200
    assert [issue["issue_id"] for issue in in_progress.json()] == [second["issue_id"]]


def test_invalid_issue_filter_is_rejected(client):
    assert client.get("/api/issues/", params={"category": "made-up"}).status_code == 422
    assert client.get("/api/issues/", params={"status": "made-up"}).status_code == 422
