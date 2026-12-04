"""Appeals list API tests: who can see which appeals."""

from app import db
import pytest
from fastapi.testclient import TestClient
from app.main import app
from tests.helpers import auth_headers

URL = "/api/moderation/appeals"


@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "appeals.db"))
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
def appeals(client, conn):
    """Two residents, each with one appeal against the same issue."""
    amira, amira_headers = log_in(client, conn, "resident", "amira@example.com")
    ben, _ = log_in(client, conn, "resident", "ben@example.com")
    issue = db.report_issue(conn, amira, "pothole", "Pothole", "Road", "CO1 1AA")
    db.create_appeal(conn, amira, issue, "My report was hidden by mistake.")
    db.create_appeal(conn, ben, issue, "My comment was removed unfairly.")
    return amira_headers


def test_new_appeal_is_pending(client, conn, appeals):
    rows = conn.execute("SELECT status FROM appeals").fetchall()

    assert [row["status"] for row in rows] == ["pending", "pending"]


def test_resident_sees_only_their_own_appeals(client, appeals):
    response = client.get(URL, headers=appeals)

    assert response.status_code == 200
    assert [a["reason"] for a in response.json()] == [
        "My report was hidden by mistake."
    ]


@pytest.mark.parametrize("role", ["moderator", "administrator"])
def test_moderators_and_admins_see_all_appeals(client, conn, appeals, role):
    _, headers = log_in(client, conn, role)

    response = client.get(URL, headers=headers)

    assert response.status_code == 200
    assert {a["reason"] for a in response.json()} == {
        "My report was hidden by mistake.",
        "My comment was removed unfairly.",
    }


def test_council_officers_cannot_see_appeals(client, conn, appeals):
    _, headers = log_in(client, conn, "council_officer")

    assert client.get(URL, headers=headers).status_code == 403


def test_appeals_need_login(client, appeals):
    assert client.get(URL).status_code == 401
