"""Unit tests for the CivicLens database layer."""

import sqlite3
import sys

from app import db
import pytest


@pytest.fixture
def conn(tmp_path):
    """Yield a connection to a temporary database."""
    connection = db.connect(str(tmp_path / "test.db"))
    yield connection
    connection.close()


@pytest.fixture
def resident(conn):
    return db.register(conn, "Amira", "Khan", "amira@example.com", "pass123")


@pytest.fixture
def officer(conn):
    return db.register(
        conn, "Oliver", "Grant", "officer@example.com", "pass123", "council_officer"
    )


@pytest.fixture
def issue(conn, resident):
    return db.report_issue(
        conn,
        resident,
        "Pothole",
        "Deep pothole by the bus stop",
        "Wivenhoe Road",
        "CO4 3SQ",
    )


@pytest.fixture
def proposal_data():
    """Valid keyword arguments for create_proposal (minus conn and user_id)."""
    return dict(
        title="Zebra crossing",
        category="Road safety",
        location="Wivenhoe Road",
        summary="Add a crossing near the bus stop",
        description="A crossing would let children cross safely.",
        affected_who="Residents, school children, bus users",
    )


class TestStory1LogIn:
    """Story 1: role-based login."""

    def test_login_works_with_correct_password(self, conn, resident):
        user = db.login(conn, "amira@example.com", "pass123")
        assert user["first_name"] == "Amira"

    def test_login_fails_with_wrong_password(self, conn, resident):
        assert db.login(conn, "amira@example.com", "wrong") is None

    def test_invalid_account_type_rejected(self, conn):
        with pytest.raises(sqlite3.IntegrityError):
            db.register(conn, "X", "Y", "x@example.com", "pass123", "king")

    def test_duplicate_email_rejected(self, conn, resident):
        with pytest.raises(sqlite3.IntegrityError):
            db.register(conn, "A", "K", "amira@example.com", "pass123")


class TestStory2ReportIssue:
    """Story 2: issue reporting."""

    def test_new_issue_starts_as_reported(self, conn, issue):
        row = conn.execute(
            "SELECT status FROM issues WHERE issue_id = ?", (issue,)
        ).fetchone()
        assert row["status"] == "reported"

    def test_issue_needs_real_user(self, conn):
        with pytest.raises(sqlite3.IntegrityError):
            db.report_issue(conn, 999, "Pothole", "x", "Road", "CO4 3SQ")


class TestStory3Search:
    """Story 3: issue search and filtering."""

    def test_search_by_keyword_and_category(self, conn, issue):
        assert len(db.search_issues(conn, "pothole")) == 1
        assert len(db.search_issues(conn, "pothole", category="Graffiti")) == 0


class TestStory4Discussion:
    """Story 4: issue discussion."""

    def test_resident_can_add_post(self, conn, issue, resident):
        db.add_post(conn, issue, resident, "question", "When will it be fixed?")
        assert conn.execute("SELECT COUNT(*) FROM posts").fetchone()[0] == 1

    def test_invalid_post_type_rejected(self, conn, issue, resident):
        with pytest.raises(sqlite3.IntegrityError):
            db.add_post(conn, issue, resident, "rant", "x")


class TestStory5StatusAndTimeline:
    """Story 5: status updates and timeline."""

    def test_officer_can_update_status(self, conn, issue, officer):
        db.update_status(conn, issue, officer, "in_progress")
        row = conn.execute(
            "SELECT status FROM issues WHERE issue_id = ?", (issue,)
        ).fetchone()
        assert row["status"] == "in_progress"

    def test_resident_cannot_update_status(self, conn, issue, resident):
        with pytest.raises(PermissionError):
            db.update_status(conn, issue, resident, "resolved")

    def test_timeline_shows_events_in_order(self, conn, issue, resident, officer):
        db.add_post(conn, issue, resident, "evidence", "Photo from today")
        db.update_status(conn, issue, officer, "in_progress")
        types = [row["type"] for row in db.get_timeline(conn, issue)]
        assert types == ["status", "evidence", "status"]


class TestProposals:
    """Proposals: create, retrieve, list and file validation."""

    def test_proposal_can_be_created_and_retrieved(self, conn, resident, proposal_data):
        pid = db.create_proposal(conn, resident, **proposal_data)
        saved = db.get_proposal(conn, pid)
        assert saved["title"] == "Zebra crossing"
        assert saved["user_id"] == resident
        assert saved["file_path"] is None

    def test_proposal_needs_real_user(self, conn, proposal_data):
        with pytest.raises(sqlite3.IntegrityError):
            db.create_proposal(conn, 999, **proposal_data)

    def test_list_proposals_filters_by_category(self, conn, resident, proposal_data):
        db.create_proposal(conn, resident, **proposal_data)
        db.create_proposal(conn, resident, **{**proposal_data, "category": "Parks"})
        assert len(db.list_proposals(conn)) == 2
        assert len(db.list_proposals(conn, category="Parks")) == 1

    def test_invalid_file_type_rejected(self):
        with pytest.raises(ValueError):
            db.save_proposal_file(None, "virus.exe")


if __name__ == "__main__":
    sys.exit(pytest.main([__file__, "-v"]))


def test_default_database_and_upload_paths_stay_in_backend_directory():
    from pathlib import Path

    backend_dir = Path(db.__file__).resolve().parent.parent

    assert Path(db.DB_PATH) == backend_dir / "civiclens.db"
    assert Path(db.UPLOAD_DIR) == backend_dir / "uploads"
