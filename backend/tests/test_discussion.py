from app import db
import pytest
from fastapi.testclient import TestClient
from app.main import app


@pytest.fixture
def discussion(tmp_path):
    conn = db.connect(str(tmp_path / "discussion.db"))
    try:
        resident = db.demo_user(conn)
        issue_id = db.report_issue(
            conn, resident, "pothole", "Pothole by the bus stop", "Demo Road", "CO1 1AA"
        )
        other_id = db.report_issue(
            conn, resident, "lighting", "Broken streetlight", "Demo Road", "CO1 1AA"
        )
        app.dependency_overrides[db.get_db] = lambda: conn
        with TestClient(app) as client:
            yield client, f"/api/issues/{issue_id}/comments", f"/api/issues/{other_id}/comments"
    finally:
        app.dependency_overrides.pop(db.get_db, None)
        conn.close()


def test_posts_are_saved_in_order_on_their_issue_only(discussion):
    client, url, other_url = discussion
    saved = []
    for kind in ("proposal", "question", "evidence", "concern"):
        response = client.post(
            url, json={"post_type": kind, "text": f"  A demo {kind}  "}
        )
        assert response.status_code == 201
        post = response.json()
        assert post["post_type"] == kind
        assert post["text"] == f"A demo {kind}"
        saved.append(post)

    assert client.get(url).json() == saved
    assert client.get(other_url).json() == []


@pytest.mark.parametrize(
    "payload",
    [{"post_type": "question", "text": "   "}, {"post_type": "reply", "text": "Hello"}],
)
def test_invalid_post_is_not_saved(discussion, payload):
    client, url, _ = discussion
    assert client.post(url, json=payload).status_code == 422
    assert client.get(url).json() == []


def test_missing_issue_returns_not_found(discussion):
    client, _, _ = discussion
    url = "/api/issues/999/comments"
    assert client.get(url).status_code == 404
    assert (
        client.post(url, json={"post_type": "question", "text": "Hello"}).status_code
        == 404
    )
