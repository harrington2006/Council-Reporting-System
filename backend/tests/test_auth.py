"""Authentication API tests: register, login, current user and logout."""

from app import db
import pytest
from fastapi.testclient import TestClient
from app.main import app

NEW_RESIDENT = {
    "first_name": "Amira",
    "surname": "Khan",
    "email": "Amira@Example.com",
    "password": "correct-horse",
}


@pytest.fixture
def conn(tmp_path):
    """An empty temporary database used by the API while each test runs."""
    conn = db.connect(str(tmp_path / "auth.db"))
    app.dependency_overrides[db.get_db] = lambda: conn
    yield conn
    app.dependency_overrides.pop(db.get_db, None)
    conn.close()


@pytest.fixture
def client(conn):
    with TestClient(app) as test_client:
        yield test_client


def log_in(client, email="amira@example.com", password="correct-horse"):
    return client.post("/api/auth/login", json={"email": email, "password": password})


def bearer(token):
    return {"Authorization": f"Bearer {token}"}


def test_register_creates_a_resident_without_returning_the_password(client):
    response = client.post("/api/auth/register", json=NEW_RESIDENT)

    assert response.status_code == 201
    user = response.json()
    assert user["email"] == "amira@example.com"
    assert user["account_type"] == "resident"
    assert "password" not in user


def test_register_ignores_a_requested_role(client):
    response = client.post(
        "/api/auth/register", json={**NEW_RESIDENT, "account_type": "administrator"}
    )

    assert response.status_code == 201
    assert response.json()["account_type"] == "resident"


def test_register_rejects_a_duplicate_email(client):
    client.post("/api/auth/register", json=NEW_RESIDENT)

    response = client.post(
        "/api/auth/register", json={**NEW_RESIDENT, "email": "amira@example.com"}
    )

    assert response.status_code == 409


@pytest.mark.parametrize(
    "change",
    [{"email": "not-an-email"}, {"password": "short"}, {"first_name": "  "}],
)
def test_register_rejects_invalid_details(client, change):
    response = client.post("/api/auth/register", json={**NEW_RESIDENT, **change})

    assert response.status_code == 422


def test_login_returns_a_token_and_the_user(client):
    client.post("/api/auth/register", json=NEW_RESIDENT)

    response = log_in(client)

    assert response.status_code == 200
    body = response.json()
    assert body["token"]
    assert body["user"]["first_name"] == "Amira"
    assert "password" not in body["user"]


@pytest.mark.parametrize(
    "email, password",
    [("amira@example.com", "wrong-password"), ("nobody@example.com", "correct-horse")],
)
def test_login_rejects_wrong_details(client, email, password):
    client.post("/api/auth/register", json=NEW_RESIDENT)

    response = log_in(client, email, password)

    assert response.status_code == 401


def test_me_returns_the_logged_in_user(client):
    client.post("/api/auth/register", json=NEW_RESIDENT)
    token = log_in(client).json()["token"]

    response = client.get("/api/users/me", headers=bearer(token))

    assert response.status_code == 200
    assert response.json()["email"] == "amira@example.com"
    assert "password" not in response.json()


@pytest.mark.parametrize("headers", [{}, bearer("made-up-token")])
def test_me_rejects_a_missing_or_unknown_token(client, headers):
    response = client.get("/api/users/me", headers=headers)

    assert response.status_code == 401


def test_logout_stops_the_token_working(client):
    client.post("/api/auth/register", json=NEW_RESIDENT)
    token = log_in(client).json()["token"]

    response = client.post("/api/auth/logout", headers=bearer(token))

    assert response.status_code == 204
    assert client.get("/api/users/me", headers=bearer(token)).status_code == 401


def test_stored_passwords_are_salted(conn):
    db.register(conn, "A", "One", "one@example.com", "same-password")
    db.register(conn, "B", "Two", "two@example.com", "same-password")

    stored = [row["password"] for row in conn.execute("SELECT password FROM users")]

    assert "same-password" not in stored
    assert stored[0] != stored[1]


def test_get_user_returns_details_without_the_password(conn):
    user_id = db.register(conn, "Amira", "Khan", "amira@example.com", "correct-horse")

    user = db.get_user(conn, user_id)

    assert user["email"] == "amira@example.com"
    assert "password" not in user


def test_get_user_returns_none_for_an_unknown_id(conn):
    assert db.get_user(conn, 999) is None
