"""Smoke tests for the public application entry points."""

from fastapi.testclient import TestClient

from app.main import app


def test_root_returns_api_welcome_message():
    with TestClient(app) as client:
        response = client.get("/")

    assert response.status_code == 200
    assert response.json() == {"message": "Welcome to CIVICLENS API"}


def test_health_check_reports_healthy():
    with TestClient(app) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}
