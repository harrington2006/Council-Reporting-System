"""Proposal API tests"""

from app import db
import pytest
from fastapi.testclient import TestClient
from app.main import app
from tests.helpers import auth_headers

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
    """A client logged in as a resident."""
    with TestClient(app) as test_client:
        test_client.headers.update(auth_headers(conn))
        yield test_client


def test_submitted_proposal_is_saved(client, conn):
    response = client.post("/api/proposals/", json=PROPOSAL)

    assert response.status_code == 201
    saved = db.get_proposal(conn, response.json()["proposal_id"])
    assert saved["title"] == "Zebra crossing"
    assert saved["affected_who"] == "Residents, school children, bus users"


def test_proposal_is_saved_under_the_logged_in_resident(client):
    proposal = client.post("/api/proposals/", json=PROPOSAL).json()

    me = client.get("/api/users/me").json()
    assert proposal["user_id"] == me["user_id"]


def test_submitting_a_proposal_needs_login(client, conn):
    del client.headers["Authorization"]

    response = client.post("/api/proposals/", json=PROPOSAL)

    assert response.status_code == 401
    assert db.list_proposals(conn) == []


def test_only_residents_can_submit_proposals(client, conn):
    moderator = auth_headers(conn, "moderator")

    response = client.post("/api/proposals/", json=PROPOSAL, headers=moderator)

    assert response.status_code == 403
    assert db.list_proposals(conn) == []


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
