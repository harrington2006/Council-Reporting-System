"""Council response retrieval API tests."""

import pytest
from fastapi import HTTPException

from app import db
from app.main import get_responses


@pytest.fixture
def response_api(tmp_path):
    conn = db.connect(str(tmp_path / "response-display.db"))
    resident_id = db.register(
        conn, "Amira", "Khan", "amira@example.com", "pass123"
    )
    officer_id = db.register(
        conn,
        "Oliver",
        "Grant",
        "officer@example.com",
        "pass123",
        "council_officer",
    )
    issue_id = db.report_issue(
        conn, resident_id, "Pothole", "Deep pothole", "Wivenhoe Road", "CO4 3SQ"
    )
    yield conn, issue_id, officer_id
    conn.close()


def test_issue_without_responses_returns_an_empty_list(response_api):
    conn, issue_id, _ = response_api

    assert get_responses(issue_id, conn) == []


def test_issue_responses_are_listed_without_private_user_fields(response_api):
    conn, issue_id, officer_id = response_api
    response_id = db.create_council_response(
        conn,
        issue_id,
        officer_id,
        "The pothole has been inspected.",
        "Highways Department",
        "Schedule a repair.",
    )

    result = get_responses(issue_id, conn)

    assert result == [
        {
            "response_id": response_id,
            "issue_id": issue_id,
            "response": "The pothole has been inspected.",
            "responsible_organisation": "Highways Department",
            "next_action": "Schedule a repair.",
            "created_at": conn.execute(
                "SELECT created_at FROM council_responses WHERE response_id = ?",
                (response_id,),
            ).fetchone()[0],
        }
    ]
    assert "user_id" not in result[0]
    assert conn.execute(
        "SELECT COUNT(*) FROM council_responses WHERE issue_id = ?",
        (issue_id,),
    ).fetchone()[0] == 1


def test_responses_for_a_missing_issue_return_not_found(response_api):
    conn, _, _ = response_api

    with pytest.raises(HTTPException) as error:
        get_responses(999, conn)

    assert error.value.status_code == 404
