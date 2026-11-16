"""Run:  python db_test.py"""
import os
import sqlite3
import sys
import tempfile
import time
import unittest

import db


class TestCivicLens(unittest.TestCase):

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.conn = db.connect(os.path.join(self.tmp.name, "test.db"))
        self.resident = db.register(self.conn, "Amira", "Khan", "amira@example.com", "pass123")
        self.officer = db.register(self.conn, "Oliver", "Grant", "officer@example.com",
                                   "pass123", "council_officer")
        self.issue = db.report_issue(self.conn, self.resident, "Pothole",
                                     "Deep pothole by the bus stop", "Wivenhoe Road", "CO4 3SQ")

    def tearDown(self):
        self.conn.close()
        self.tmp.cleanup()

    # Story 1
    def test_story1_login_works_with_correct_password(self):
        """Story 1: login works with the correct password"""
        user = db.login(self.conn, "amira@example.com", "pass123")
        self.assertEqual(user["first_name"], "Amira")

    def test_story1_login_fails_with_wrong_password(self):
        """Story 1: login fails with a wrong password"""
        self.assertIsNone(db.login(self.conn, "amira@example.com", "wrong"))

    def test_story1_invalid_account_type_rejected(self):
        """Story 1: an invalid account type is rejected"""
        with self.assertRaises(sqlite3.IntegrityError):
            db.register(self.conn, "X", "Y", "x@example.com", "pass123", "king")

    def test_story1_duplicate_email_rejected(self):
        """Story 1: a duplicate email is rejected"""
        with self.assertRaises(sqlite3.IntegrityError):
            db.register(self.conn, "A", "K", "amira@example.com", "pass123")

    # Story 2
    def test_story2_report_issue_starts_as_reported(self):
        """Story 2: a new issue starts as 'reported'"""
        issue = self.conn.execute("SELECT status FROM issues WHERE issue_id = ?",
                                  (self.issue,)).fetchone()
        self.assertEqual(issue["status"], "reported")

    def test_story2_report_issue_needs_real_user(self):
        """Story 2: an issue needs a real user"""
        with self.assertRaises(sqlite3.IntegrityError):
            db.report_issue(self.conn, 999, "Pothole", "x", "Road", "CO4 3SQ")

    # Story 3
    def test_story3_search_by_keyword_and_category(self):
        """Story 3: search by keyword and category"""
        self.assertEqual(len(db.search_issues(self.conn, "pothole")), 1)
        self.assertEqual(len(db.search_issues(self.conn, "pothole", category="Graffiti")), 0)

    # Story 4
    def test_story4_add_post(self):
        """Story 4: a resident can add a post"""
        db.add_post(self.conn, self.issue, self.resident, "question", "When will it be fixed?")
        count = self.conn.execute("SELECT COUNT(*) FROM posts").fetchone()[0]
        self.assertEqual(count, 1)

    def test_story4_invalid_post_type_rejected(self):
        """Story 4: an invalid post type is rejected"""
        with self.assertRaises(sqlite3.IntegrityError):
            db.add_post(self.conn, self.issue, self.resident, "rant", "x")

    # Story 5
    def test_story5_officer_can_update_status(self):
        """Story 5: a council officer can update the status"""
        db.update_status(self.conn, self.issue, self.officer, "in_progress")
        status = self.conn.execute("SELECT status FROM issues WHERE issue_id = ?",
                                   (self.issue,)).fetchone()[0]
        self.assertEqual(status, "in_progress")

    def test_story5_resident_cannot_update_status(self):
        """Story 5: a resident cannot update the status"""
        with self.assertRaises(PermissionError):
            db.update_status(self.conn, self.issue, self.resident, "resolved")

    def test_story5_timeline_shows_changes_in_order(self):
        """Story 5: the timeline shows events in order"""
        db.add_post(self.conn, self.issue, self.resident, "evidence", "Photo from today")
        db.update_status(self.conn, self.issue, self.officer, "in_progress")
        types = [row["type"] for row in db.get_timeline(self.conn, self.issue)]
        self.assertEqual(types, ["status", "evidence", "status"])


# ---------------------------------------------------------------- pretty output
GREEN, RED, BOLD, DIM, RESET = "\033[32m", "\033[31m", "\033[1m", "\033[2m", "\033[0m"


STORY_NAMES = {
    "Story 1": "Log in by role",
    "Story 2": "Report an issue",
    "Story 3": "Search and filter issues",
    "Story 4": "Discuss an issue",
    "Story 5": "Update status and timeline",
}


def run_pretty():
    os.system("")  # switches on colours in the Windows console
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(TestCivicLens)
    passed, failures, current_story = 0, [], None
    start = time.perf_counter()

    print(f"\n{BOLD}CivicLens database tests{RESET}")
    for test in suite:
        story, _, description = test.shortDescription().partition(": ")
        if story != current_story:
            print(f"\n{BOLD}{story}: {STORY_NAMES.get(story, '')}{RESET}")
            current_story = story
        result = unittest.TestResult()
        test.run(result)
        problems = result.failures + result.errors
        if problems:
            print(f"  {RED}FAIL{RESET}  {description}")
            failures.append((description, problems[0][1]))
        else:
            print(f"  {GREEN}PASS{RESET}  {description}")
            passed += 1

    for description, trace in failures:
        print(f"\n{RED}{BOLD}FAILED: {description}{RESET}\n{DIM}{trace}{RESET}")

    total, seconds = passed + len(failures), time.perf_counter() - start
    colour = GREEN if not failures else RED
    print(f"\n{colour}{BOLD}{passed}/{total} passed{RESET}  {DIM}({seconds:.2f}s){RESET}\n")
    return not failures


if __name__ == "__main__":
    sys.exit(0 if run_pretty() else 1)
