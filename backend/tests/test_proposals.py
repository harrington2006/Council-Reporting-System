"""Proposal API tests"""

from app import db
import pytest
from fastapi.testclient import TestClient
from backend.app.main import app

PROPOSAL = {
    "title": "Zebra crossing",
    "category": "transport-roads",
    "location": "Wivenhoe Road",
    "summary": "Add a crossing near the bus stop",
    "description": "A crossing would let children cross safely.",
    "affected_who": "Residents, school children, bus users",
}


@pytest.fixture
def conn(tmp_path):
    """An empty temporary database used by the API while each test runs."""
    conn = db.connect(str(tmp_path / "proposals.db"))
    app.dependency_overrides[db.get_db] = lambda: conn
    yield conn
    app.dependency_overrides.pop(db.get_db, None)
    conn.close()


@pytest.fixture
def client(conn):
    with TestClient(app) as test_client:
        yield test_client


def test_submitted_proposal_is_saved(client, conn):
    response = client.post("/api/proposals/", json=PROPOSAL)

    assert response.status_code == 201
    saved = db.get_proposal(conn, response.json()["proposal_id"])
    assert saved["title"] == "Zebra crossing"
    assert saved["affected_who"] == "Residents, school children, bus users"


def test_proposal_is_saved_under_demo_resident(client, conn):
    # Until login reaches the backend, proposals belong to one demo resident.
    first = client.post("/api/proposals/", json=PROPOSAL).json()
    second = client.post("/api/proposals/", json=PROPOSAL).json()

    assert first["user_id"] == second["user_id"]
    user = conn.execute(
        "SELECT account_type FROM users WHERE user_id = ?", (first["user_id"],)
    ).fetchone()
    assert user["account_type"] == "resident"


def test_list_returns_submitted_proposals(client):
    client.post("/api/proposals/", json=PROPOSAL)

    response = client.get("/api/proposals/")

    assert response.status_code == 200
    assert [p["title"] for p in response.json()] == ["Zebra crossing"]


@pytest.mark.parametrize(
    "keyword",
    ["zebra", "transport-roads", "Wivenhoe", "school children"],
)
def test_list_filters_proposals_across_fields(client, keyword):
    client.post("/api/proposals/", json=PROPOSAL)
    client.post(
        "/api/proposals/",
        json={
            **PROPOSAL,
            "title": "Community garden",
            "category": "parks-green-spaces",
            "location": "Castle Park",
            "summary": "Build a garden for the neighborhood",
            "description": "Create a community garden in the park.",
            "affected_who": "Local gardeners",
        },
    )

    response = client.get("/api/proposals/", params={"keyword": keyword})

    assert response.status_code == 200
    assert [proposal["title"] for proposal in response.json()] == ["Zebra crossing"]


def test_list_returns_no_proposals_when_keyword_does_not_match(client):
    client.post("/api/proposals/", json=PROPOSAL)

    response = client.get("/api/proposals/", params={"keyword": "library"})

    assert response.status_code == 200
    assert response.json() == []


def test_proposal_without_title_is_rejected(client, conn):
    response = client.post(
        "/api/proposals/", json={k: v for k, v in PROPOSAL.items() if k != "title"}
    )

    assert response.status_code == 422
    assert db.list_proposals(conn) == []


@pytest.mark.parametrize("field", PROPOSAL)
def test_proposal_with_blank_field_is_rejected(client, conn, field):
    response = client.post("/api/proposals/", json={**PROPOSAL, field: "   "})

    assert response.status_code == 422
    assert db.list_proposals(conn) == []
