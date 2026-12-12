import pytest

from app import db
from app.main import get_dashboard


@pytest.fixture
def dashboard_db(tmp_path):
    conn = db.connect(str(tmp_path / "dashboard.db"))
    resident_id = db.register(
        conn, "Test", "Resident", "resident@example.com", "pass123"
    )
    officer_id = db.register(
        conn,
        "Test",
        "Officer",
        "officer@example.com",
        "pass123",
        "council_officer",
    )
    try:
        yield conn, resident_id, officer_id
    finally:
        conn.close()


def add_issue(conn, user_id, category, status, created_at, hidden=False):
    issue_id = db.report_issue(
        conn,
        user_id,
        category,
        f"Description for {category}",
        f"{category} street",
        "CO4 3SQ",
    )
    conn.execute(
        "UPDATE issues SET status = ?, created_at = ?, is_hidden = ? "
        "WHERE issue_id = ?",
        (status, created_at, int(hidden), issue_id),
    )
    conn.commit()
    return issue_id


def add_response(conn, issue_id, user_id, created_at):
    response_id = db.create_council_response(
        conn,
        issue_id,
        user_id,
        "Issue inspected.",
        "Council",
        "Schedule follow-up.",
    )
    conn.execute(
        "UPDATE council_responses SET created_at = ? WHERE response_id = ?",
        (created_at, response_id),
    )
    conn.commit()


def test_dashboard_aggregates_public_issues_and_first_response_times(dashboard_db):
    conn, resident_id, officer_id = dashboard_db
    oldest_unresolved = add_issue(
        conn, resident_id, "pothole", "reported", "2026-01-01 00:00:00"
    )
    resolved = add_issue(
        conn, resident_id, "lighting", "resolved", "2026-01-02 00:00:00"
    )
    add_issue(conn, resident_id, "pothole", "closed", "2026-01-03 00:00:00")
    newest_unresolved = add_issue(
        conn, resident_id, "litter", "in_progress", "2026-01-04 00:00:00"
    )
    hidden = add_issue(
        conn, resident_id, "other", "reported", "2026-01-05 00:00:00", hidden=True
    )

    add_response(conn, oldest_unresolved, officer_id, "2026-01-03 00:00:00")
    add_response(conn, resolved, officer_id, "2026-01-06 00:00:00")
    add_response(conn, resolved, officer_id, "2026-01-04 00:00:00")
    add_response(conn, hidden, officer_id, "2026-01-06 00:00:00")

    result = get_dashboard(conn)

    assert result["total_reports"] == 4
    assert result["unresolved_issues"] == 2
    assert result["resolved_closed"] == 2
    assert result["average_response_days"] == 2.0
    assert result["themes"] == [
        {"category": "pothole", "count": 2},
        {"category": "lighting", "count": 1},
        {"category": "litter", "count": 1},
    ]
    assert result["issue_themes"] == result["themes"]
    assert [issue["issue_id"] for issue in result["unresolved"]] == [
        newest_unresolved,
        oldest_unresolved,
    ]


def test_dashboard_with_no_public_issues_returns_empty_metrics(dashboard_db):
    conn, resident_id, _ = dashboard_db
    add_issue(
        conn, resident_id, "pothole", "reported", "2026-01-01 00:00:00", hidden=True
    )

    result = get_dashboard(conn)

    assert result == {
        "total_reports": 0,
        "unresolved_issues": 0,
        "resolved_closed": 0,
        "average_response_days": None,
        "themes": [],
        "issue_themes": [],
        "unresolved": [],
    }
