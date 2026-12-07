import pytest
from app import db

@pytest.fixture
def conn(tmp_path):
    conn = db.connect(str(tmp_path / "decisions.db"))
    yield conn
    conn.close()

@pytest.fixture
def users(conn):
    return [
        db.register(conn, name, "Test", f"{name.lower()}@example.com", "pass123")
        for name in ("Amira", "Ben", "Cara")
    ]

def make_issue(conn, user_id, description="Deep pothole"):
    return db.report_issue(
        conn, user_id, "Pothole", description, "Wivenhoe Road", "CO4 3SQ"
    )

def test_vote_is_saved(conn, users):
    issue = make_issue(conn, users[0])
    assert db.cast_vote(conn, issue, users[1]) is True
    row = conn.execute("SELECT issue_id, user_id FROM decisions").fetchone()
    assert (row["issue_id"], row["user_id"]) == (issue, users[1])

def test_same_user_cannot_vote_twice_for_one_issue(conn, users):
    issue = make_issue(conn, users[0])
    assert db.cast_vote(conn, issue, users[0]) is True
    assert db.cast_vote(conn, issue, users[0]) is False
    assert conn.execute("SELECT count(*) FROM decisions").fetchone()[0] == 1

def test_vote_for_missing_issue_is_rejected(conn, users):
    assert db.cast_vote(conn, 999, users[0]) is False
    assert conn.execute("SELECT count(*) FROM decisions").fetchone()[0] == 0


def test_removed_vote_can_be_cast_again(conn, users):
    issue = make_issue(conn, users[0])
    db.cast_vote(conn, issue, users[0])
    db.remove_vote(conn, issue, users[0])
    assert conn.execute("SELECT count(*) FROM decisions").fetchone()[0] == 0
    assert db.cast_vote(conn, issue, users[0]) is True

def test_ranking_orders_issues_by_votes(conn, users):
    low = make_issue(conn, users[0], "Pothole")
    high = make_issue(conn, users[0], "Broken street light")
    none = make_issue(conn, users[0], "Overflowing bin")
    db.cast_vote(conn, low, users[0])
    for user in users:
        db.cast_vote(conn, high, user)
        
    ranking = db.get_priority_ranking(conn)
    assert [(r["issue_id"], r["votes"]) for r in ranking] == [
        (high, 3),
        (low, 1),
        (none, 0),
    ]