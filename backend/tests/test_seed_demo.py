from contextlib import closing

from app import db
from data_demo import seed_demo as demo
from data_demo.seed_demo import seed_demo


def test_demo_seed_adds_a_login_for_each_role(tmp_path):
    with closing(db.connect(tmp_path / "demo.db")) as conn:
        seed_demo(conn)
        seed_demo(conn)

        roles = {
            db.login(conn, email, demo.DEMO_PASSWORD)["account_type"]
            for email in (
                "sam@civiclens.local",
                "maya@civiclens.local",
                "jo@civiclens.local",
                "priya@civiclens.local",
            )
        }

    assert roles == {"resident", "moderator", "council_officer", "administrator"}


def test_demo_seed_adds_appeals_once(tmp_path):
    with closing(db.connect(tmp_path / "demo.db")) as conn:
        seed_demo(conn)
        appeals = db.list_appeals(conn)
        seed_demo(conn)

        assert appeals
        assert db.list_appeals(conn) == appeals


def test_demo_seed_preserves_existing_data_and_can_be_rerun(tmp_path):
    with closing(db.connect(tmp_path / "demo.db")) as conn:
        resident = db.demo_user(conn)
        existing_issue = db.report_issue(
            conn, resident, "other", "Keep this report", "Test Road", "TEST 1AA"
        )
        original_proposal = db.create_proposal(
            conn,
            resident,
            "Keep this proposal",
            "other",
            "Test Road",
            "Existing summary",
            "Existing description",
            "Existing impact",
        )

        seed_demo(conn)
        issues = db.search_issues(conn)
        proposals = db.list_proposals(conn)
        pothole = db.search_issues(conn, "demo pothole")[0]
        posts = db.get_timeline(conn, pothole["issue_id"])

        seed_demo(conn)

        assert db.search_issues(conn) == issues
        assert db.list_proposals(conn) == proposals
        assert db.get_timeline(conn, pothole["issue_id"]) == posts
        assert len(issues) > 2
        assert len(proposals) > 2
        assert any(issue["issue_id"] == existing_issue for issue in issues)
        assert any(
            proposal["proposal_id"] == original_proposal for proposal in proposals
        )
        assert {event["type"] for event in posts} == {
            "status",
            "proposal",
            "question",
            "evidence",
            "concern",
        }
