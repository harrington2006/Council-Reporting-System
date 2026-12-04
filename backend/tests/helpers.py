"""Shared test helpers."""

from app import db


def auth_headers(conn, role="resident", email=None):
    """Create a user with this role and return headers that log in as them."""
    email = email or f"{role}@example.com"
    user_id = db.register(conn, "Test", role.title(), email, "test-password", role)
    return {"Authorization": f"Bearer {db.create_session(conn, user_id)}"}
