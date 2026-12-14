"""Tests for issue reporting API."""

from app import db
import pytest
from fastapi.testclient import TestClient
from app.main import app
from tests.helpers import auth_headers


@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "issues.db"))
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


def payload(**overrides):
    data = {
        "category": "pothole",
        "street_name": "Wivenhoe Road",
        "postcode": "CO4 3SQ",
        "description": "A deep pothole near the bus stop.",
        "desired_outcome": "Please repair the road surface.",
    }
    return {**data, **overrides}


def test_issue_is_created_and_linked_to_the_logged_in_resident(client):
    response = client.post("/api/issues/", json=payload())
    assert response.status_code == 201
    issue = response.json()
    assert issue["issue_id"] > 0
    assert issue["status"] == "reported"
    assert issue["category"] == "pothole"
    assert issue["desired_outcome"] == "Please repair the road surface."
    me = client.get("/api/users/me").json()
    assert issue["user_id"] == me["user_id"]


def test_reporting_an_issue_needs_login(client, conn):
    del client.headers["Authorization"]

    response = client.post("/api/issues/", json=payload())

    assert response.status_code == 401
    assert db.search_issues(conn) == []


def test_only_residents_can_report_issues(client, conn):
    officer = auth_headers(conn, "council_officer")

    response = client.post("/api/issues/", json=payload(), headers=officer)

    assert response.status_code == 403
    assert db.search_issues(conn) == []


def test_issue_creates_initial_status_history(client, conn):
    response = client.post("/api/issues/", json=payload())
    issue_id = response.json()["issue_id"]
    history = conn.execute(
        "SELECT new_status FROM status_history WHERE issue_id = ?", (issue_id,)
    ).fetchall()
    assert [row["new_status"] for row in history] == ["reported"]


def test_missing_required_field_is_rejected(client, conn):
    data = payload()
    del data["desired_outcome"]
    response = client.post("/api/issues/", json=data)
    assert response.status_code == 422
    assert conn.execute("SELECT count(*) FROM issues").fetchone()[0] == 0


def test_invalid_category_is_rejected(client, conn):
    response = client.post("/api/issues/", json=payload(category="made-up"))
    assert response.status_code == 422
    assert conn.execute("SELECT count(*) FROM issues").fetchone()[0] == 0


def test_issues_can_be_filtered_by_category_and_status(client, conn):
    first = client.post("/api/issues/", json=payload(category="pothole")).json()
    second = client.post(
        "/api/issues/",
        json=payload(category="litter", description="Loose rubbish by the park."),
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


def test_issue_detail_returns_the_reported_issue(client):
    created = client.post("/api/issues/", json=payload()).json()

    response = client.get(f"/api/issues/{created['issue_id']}")

    assert response.status_code == 200
    issue = response.json()
    assert issue["issue_id"] == created["issue_id"]
    assert issue["category"] == "pothole"
    assert issue["street_name"] == "Wivenhoe Road"
    assert issue["description"] == "A deep pothole near the bus stop."
    assert issue["desired_outcome"] == "Please repair the road surface."
    assert issue["status"] == "reported"
    assert issue["created_at"]


def test_issue_detail_rejects_an_unknown_issue(client):
    response = client.get("/api/issues/999999")

    assert response.status_code == 404
    assert response.json() == {"detail": "Issue not found."}


def test_issue_timeline_includes_status_changes_and_comments(client, conn):
    created = client.post("/api/issues/", json=payload()).json()
    issue_id = created["issue_id"]
    officer_id = db.register(
        conn,
        "Demo",
        "Officer",
        "timeline.officer@example.com",
        "unused",
        "council_officer",
    )
    db.update_status(conn, issue_id, officer_id, "in_progress")
    db.add_post(conn, issue_id, created["user_id"], "question", "Is a repair scheduled?")

    response = client.get(f"/api/issues/{issue_id}/timeline")

    assert response.status_code == 200
    timeline = response.json()
    assert [event["type"] for event in timeline] == ["status", "status", "question"]
    assert timeline[0]["detail"] == "reported"
    assert timeline[1]["detail"] == "reported -> in_progress"
    assert timeline[2]["detail"] == "Is a repair scheduled?"


@pytest.fixture
def uploads(tmp_path, monkeypatch):
    """Store uploaded photos in a temporary folder."""
    monkeypatch.setattr(db, "BACKEND_DIR", str(tmp_path))
    monkeypatch.setattr(db, "UPLOAD_DIR", str(tmp_path / "uploads"))
    return tmp_path


def png(name="road.png", content=b"fake image bytes", content_type="image/png"):
    return {"photo": (name, content, content_type)}


def test_resident_can_add_a_photo_to_their_report(client, uploads):
    issue_id = client.post("/api/issues/", json=payload()).json()["issue_id"]

    response = client.post(f"/api/issues/{issue_id}/photo", files=png())

    assert response.status_code == 200
    photo_path = response.json()["photo_path"]
    assert photo_path.startswith("uploads/") and photo_path.endswith(".png")
    assert (uploads / photo_path).read_bytes() == b"fake image bytes"


def test_photo_can_only_be_added_by_the_reporter(client, conn, uploads):
    issue_id = client.post("/api/issues/", json=payload()).json()["issue_id"]
    other_resident = auth_headers(conn, email="other.resident@example.com")

    response = client.post(
        f"/api/issues/{issue_id}/photo", files=png(), headers=other_resident
    )

    assert response.status_code == 403
    assert not (uploads / "uploads").exists()


def test_photo_for_an_unknown_issue_is_rejected(client, uploads):
    response = client.post("/api/issues/999999/photo", files=png())

    assert response.status_code == 404


def test_report_keeps_only_one_photo(client, uploads):
    issue_id = client.post("/api/issues/", json=payload()).json()["issue_id"]
    client.post(f"/api/issues/{issue_id}/photo", files=png())

    response = client.post(f"/api/issues/{issue_id}/photo", files=png())

    assert response.status_code == 409


def test_photo_must_be_a_jpg_or_png(client, uploads):
    issue_id = client.post("/api/issues/", json=payload()).json()["issue_id"]

    response = client.post(
        f"/api/issues/{issue_id}/photo",
        files=png(name="road.gif", content_type="image/gif"),
    )

    assert response.status_code == 415


def test_issue_stores_the_pinned_map_location(client):
    response = client.post(
        "/api/issues/", json=payload(latitude=51.88912, longitude=0.94321)
    )
    assert response.status_code == 201
    issue = response.json()
    assert issue["latitude"] == 51.88912
    assert issue["longitude"] == 0.94321

    detail = client.get(f"/api/issues/{issue['issue_id']}").json()
    assert (detail["latitude"], detail["longitude"]) == (51.88912, 0.94321)


def test_issue_without_a_map_pin_has_no_coordinates(client):
    issue = client.post("/api/issues/", json=payload()).json()
    assert issue["latitude"] is None
    assert issue["longitude"] is None


@pytest.mark.parametrize(
    "coordinates",
    [
        {"latitude": 51.88},
        {"longitude": 0.94},
        {"latitude": 91, "longitude": 0.94},
        {"latitude": 51.88, "longitude": -181},
    ],
)
def test_issue_rejects_incomplete_or_invalid_coordinates(client, conn, coordinates):
    response = client.post("/api/issues/", json=payload(**coordinates))
    assert response.status_code == 422
    assert db.search_issues(conn) == []
