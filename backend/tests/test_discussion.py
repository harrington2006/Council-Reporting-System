from app import db
import pytest
from fastapi.testclient import TestClient
from app.main import app
from tests.helpers import auth_headers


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
            client.headers.update(auth_headers(conn))  # logged in as a resident
            yield client, f"/api/issues/{issue_id}/comments", f"/api/issues/{other_id}/comments"
    finally:
        app.dependency_overrides.pop(db.get_db, None)
        conn.close()


def current_db():
    """The temporary database the discussion fixture gave the API."""
    return app.dependency_overrides[db.get_db]()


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

    comments = client.get(url).json()
    assert [comment["post_id"] for comment in comments] == [
        post["post_id"] for post in saved
    ]
    assert comments[0]["author"] == "Test Resident"
    assert comments[0]["account_type"] == "resident"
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


def test_post_is_saved_under_the_logged_in_resident(discussion):
    client, url, _ = discussion

    post = client.post(url, json={"post_type": "question", "text": "Hello"}).json()

    me = client.get("/api/users/me").json()
    saved = current_db().execute(
        "SELECT user_id FROM posts WHERE post_id = ?", (post["post_id"],)
    ).fetchone()
    assert saved["user_id"] == me["user_id"]


def test_posting_needs_login(discussion):
    client, url, _ = discussion
    del client.headers["Authorization"]

    response = client.post(url, json={"post_type": "question", "text": "Hello"})

    assert response.status_code == 401
    assert client.get(url).json() == []


def test_only_residents_can_post(discussion):
    client, url, _ = discussion
    officer = auth_headers(current_db(), "council_officer")

    response = client.post(
        url, json={"post_type": "question", "text": "Hello"}, headers=officer
    )

    assert response.status_code == 403
    assert client.get(url).json() == []
