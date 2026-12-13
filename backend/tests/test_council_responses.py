"""Tests for the council response record data model."""

import sqlite3

import pytest

from app import db


@pytest.fixture
def conn(tmp_path):
    connection = db.connect(str(tmp_path / "test.db"))
    yield connection
    connection.close()


@pytest.fixture
def officer(conn):
    return db.register(
        conn, "Oliver", "Grant", "officer@example.com", "pass123", "council_officer"
    )


@pytest.fixture
def issue(conn):
    resident = db.register(conn, "Amira", "Khan", "amira@example.com", "pass123")
    return db.report_issue(
        conn, resident, "Pothole", "Deep pothole", "Wivenhoe Road", "CO4 3SQ"
    )


def test_council_response_schema_links_issue_and_officer(conn):
    columns = {
        row["name"]: row
        for row in conn.execute("PRAGMA table_info(council_responses)")
    }

    assert set(columns) == {
        "response_id",
        "issue_id",
        "user_id",
        "response",
        "responsible_organisation",
        "next_action",
        "created_at",
    }
    assert columns["response"]["notnull"] == 1
    assert columns["responsible_organisation"]["notnull"] == 1
    assert columns["next_action"]["notnull"] == 1
    assert "strftime" in columns["created_at"]["dflt_value"]

    foreign_keys = {
        (row["from"], row["table"], row["to"])
        for row in conn.execute("PRAGMA foreign_key_list(council_responses)")
    }
    assert foreign_keys == {
        ("issue_id", "issues", "issue_id"),
        ("user_id", "users", "user_id"),
    }


def test_council_response_record_can_be_stored(conn, issue, officer):
    cursor = conn.execute(
        """
        INSERT INTO council_responses
            (issue_id, user_id, response, responsible_organisation, next_action)
        VALUES (?, ?, ?, ?, ?)
        """,
        (
            issue,
            officer,
            "The pothole has been inspected.",
            "Highways Department",
            "Schedule a repair.",
        ),
    )
    conn.commit()

    saved = conn.execute(
        "SELECT * FROM council_responses WHERE response_id = ?",
        (cursor.lastrowid,),
    ).fetchone()

    assert saved["issue_id"] == issue
    assert saved["user_id"] == officer
    assert saved["response"] == "The pothole has been inspected."
    assert saved["responsible_organisation"] == "Highways Department"
    assert saved["next_action"] == "Schedule a repair."
    assert saved["created_at"]


def test_council_response_rejects_missing_issue(conn, officer):
    with pytest.raises(sqlite3.IntegrityError):
        conn.execute(
            """
            INSERT INTO council_responses
                (issue_id, user_id, response, responsible_organisation, next_action)
            VALUES (?, ?, ?, ?, ?)
            """,
            (999, officer, "Response", "Council", "Follow up"),
        )


def save_response(conn, issue, officer, text):
    return db.create_council_response(
        conn, issue, officer, text, "Highways Department", "Schedule a repair."
    )


def test_council_responses_are_listed_oldest_first(conn, issue, officer):
    first = save_response(conn, issue, officer, "Inspected.")
    second = save_response(conn, issue, officer, "Repaired.")

    listed = db.list_council_responses(conn, issue)

    assert [row["response_id"] for row in listed] == [first, second]
    assert "user_id" not in listed[0]


def test_issue_without_council_responses_lists_nothing(conn, issue):
    assert db.list_council_responses(conn, issue) == []


def test_saved_council_response_can_be_fetched(conn, issue, officer):
    response_id = save_response(conn, issue, officer, "Inspected.")

    saved = db.get_council_response(conn, response_id)

    assert saved["user_id"] == officer
    assert saved["response"] == "Inspected."
