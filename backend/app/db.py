"""
CivicLens database (SQLite).

The database file and tables are created automatically on first connection.

FastAPI usage:
    @app.get("/issues")
    def issues(conn = Depends(db.get_db)):
        return db.search_issues(conn)
"""

import hashlib
import hmac
import os
import secrets
import shutil
import sqlite3
import uuid

APP_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.dirname(APP_DIR)
DB_PATH = os.path.join(BACKEND_DIR, "civiclens.db")
UPLOAD_DIR = os.path.join(BACKEND_DIR, "uploads")

SCHEMA = """
CREATE TABLE IF NOT EXISTS users (
    user_id      INTEGER PRIMARY KEY,
    first_name   TEXT NOT NULL,
    surname      TEXT NOT NULL,
    email        TEXT NOT NULL UNIQUE,
    password     TEXT NOT NULL,
    account_type TEXT NOT NULL
                 CHECK (account_type IN ('resident','moderator','council_officer','administrator'))
);

CREATE TABLE IF NOT EXISTS issues (
    issue_id        INTEGER PRIMARY KEY,
    user_id         INTEGER NOT NULL REFERENCES users(user_id),
    category        TEXT NOT NULL,
    description     TEXT NOT NULL,
    desired_outcome TEXT,
    street_name     TEXT NOT NULL,
    postcode        TEXT NOT NULL,
    photo_path      TEXT,
    latitude        REAL,
    longitude       REAL,
    status          TEXT NOT NULL DEFAULT 'reported',
    created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
);

CREATE TABLE IF NOT EXISTS posts (
    post_id    INTEGER PRIMARY KEY,
    issue_id   INTEGER NOT NULL REFERENCES issues(issue_id),
    user_id    INTEGER NOT NULL REFERENCES users(user_id),
    post_type  TEXT NOT NULL CHECK (post_type IN ('proposal','question','evidence','concern')),
    text       TEXT NOT NULL,
    seq        INTEGER NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
);

CREATE TABLE IF NOT EXISTS status_history (
    history_id INTEGER PRIMARY KEY,
    issue_id   INTEGER NOT NULL REFERENCES issues(issue_id),
    user_id    INTEGER NOT NULL REFERENCES users(user_id),
    old_status TEXT,
    new_status TEXT NOT NULL,
    seq        INTEGER NOT NULL,
    changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
);

CREATE TABLE IF NOT EXISTS council_responses (
    response_id                INTEGER PRIMARY KEY,
    issue_id                   INTEGER NOT NULL REFERENCES issues(issue_id),
    user_id                    INTEGER NOT NULL REFERENCES users(user_id),
    response                   TEXT NOT NULL,
    responsible_organisation   TEXT NOT NULL,
    next_action                TEXT NOT NULL,
    created_at                 TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
);

CREATE TABLE IF NOT EXISTS proposals (
    proposal_id    INTEGER PRIMARY KEY,
    user_id        INTEGER NOT NULL REFERENCES users(user_id),
    title          TEXT NOT NULL,
    category       TEXT NOT NULL,
    location       TEXT NOT NULL,
    summary        TEXT NOT NULL,
    description    TEXT NOT NULL,
    affected_who   TEXT NOT NULL,
    file_path      TEXT,
    created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
);

CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(user_id),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
);

CREATE TABLE IF NOT EXISTS votes (
    vote_id     INTEGER PRIMARY KEY,
    issue_id    INTEGER NOT NULL REFERENCES issues(issue_id),
    user_id     INTEGER NOT NULL REFERENCES users(user_id),
    created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    UNIQUE (issue_id, user_id)
);

CREATE TABLE IF NOT EXISTS appeals (
    appeal_id  INTEGER PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(user_id),
    issue_id   INTEGER NOT NULL REFERENCES issues(issue_id),
    reason     TEXT NOT NULL,
    status     TEXT NOT NULL DEFAULT 'pending'
               CHECK (status IN ('pending','accepted','rejected')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now'))
);

CREATE TABLE IF NOT EXISTS moderation_decisions (
    decision_id  INTEGER PRIMARY KEY,
    moderator_id INTEGER NOT NULL REFERENCES users(user_id),
    issue_id     INTEGER REFERENCES issues(issue_id),
    post_id      INTEGER REFERENCES posts(post_id),
    rule_number  INTEGER NOT NULL CHECK (rule_number BETWEEN 1 AND 4),
    reason       TEXT NOT NULL CHECK (trim(reason) <> ''),
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    CHECK ((issue_id IS NULL) <> (post_id IS NULL))
);

CREATE TABLE IF NOT EXISTS duplicate_flags (
    flag_id      INTEGER PRIMARY KEY,
    issue_id     INTEGER NOT NULL REFERENCES issues(issue_id),
    duplicate_of INTEGER NOT NULL REFERENCES issues(issue_id),
    flagged_by   INTEGER NOT NULL REFERENCES users(user_id),
    reason       TEXT NOT NULL CHECK (trim(reason) <> ''),
    status       TEXT NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','confirmed','rejected')),
    reviewed_by  INTEGER REFERENCES users(user_id),
    reviewed_at  TEXT,
    seq          INTEGER NOT NULL,
    review_seq   INTEGER,
    created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%d %H:%M:%f', 'now')),
    CHECK (issue_id <> duplicate_of)
);
"""

HIDDEN_FLAG = "INTEGER NOT NULL DEFAULT 0 CHECK (is_hidden IN (0, 1))"
REVIEWED_FLAG = "INTEGER NOT NULL DEFAULT 0 CHECK (is_reviewed IN (0, 1))"

# Columns added after the first release. Older databases get them on connect.
ADDED_COLUMNS = {
    "issues": {
        "is_hidden": HIDDEN_FLAG,
        "is_reviewed": REVIEWED_FLAG,
        "latitude": "REAL",
        "longitude": "REAL",
    },
    "posts": {"is_hidden": HIDDEN_FLAG},
    "appeals": {
        "decision_id": "INTEGER REFERENCES moderation_decisions(decision_id)",
        "reviewed_by": "INTEGER REFERENCES users(user_id)",
        "outcome_note": "TEXT",
        "reviewed_at": "TEXT",
    },
}

HIDEABLE_TABLES = {"issue_id": "issues", "post_id": "posts"}
MODERATOR_ROLES = ("moderator", "administrator")
NOW = "strftime('%Y-%m-%d %H:%M:%f', 'now')"


class NotFoundError(ValueError):
    pass


# Next number in the shared timeline order (clock times can tie, this cannot)
NEXT_SEQ = """(SELECT coalesce(max(seq), 0) + 1 FROM
              (SELECT seq FROM posts UNION ALL SELECT seq FROM status_history
               UNION ALL SELECT seq FROM duplicate_flags
               UNION ALL SELECT review_seq FROM duplicate_flags))"""


def connect(path=DB_PATH):
    # check_same_thread=False: FastAPI may open the connection in one thread
    # and use it in another. Safe here because each request gets its own connection.
    conn = sqlite3.connect(path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON")
    conn.executescript(SCHEMA)
    upgrade_schema(conn)
    return conn


def upgrade_schema(conn):
    for table, columns in ADDED_COLUMNS.items():
        add_missing_columns(conn, table, columns)
    conn.execute(
        "CREATE UNIQUE INDEX IF NOT EXISTS one_appeal_per_decision "
        "ON appeals (decision_id)"
    )
    conn.commit()


def add_missing_columns(conn, table, columns):
    existing = {row["name"] for row in conn.execute(f"PRAGMA table_info({table})")}
    for name, definition in columns.items():
        if name not in existing:
            conn.execute(f"ALTER TABLE {table} ADD COLUMN {name} {definition}")


def get_db():
    """FastAPI dependency: one connection per request, closed afterwards."""
    conn = connect()
    try:
        yield conn
    finally:
        conn.close()


def save_photo(file, filename):
    """Save an uploaded photo to uploads/ and return the path to store.
    With FastAPI: save_photo(photo.file, photo.filename)"""
    ext = os.path.splitext(filename)[1].lower()
    if ext not in (".jpg", ".jpeg", ".png"):
        raise ValueError("photo must be .jpg, .jpeg or .png")
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    name = uuid.uuid4().hex + ext
    with open(os.path.join(UPLOAD_DIR, name), "wb") as out:
        shutil.copyfileobj(file, out)
    return "uploads/" + name


def hash_password(password):
    """Store as "salt$hash". A random salt per user means equal passwords
    get different stored values."""
    salt = os.urandom(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return salt.hex() + "$" + digest.hex()


def check_password(password, stored):
    if "$" not in stored:  # older unsalted rows cannot be checked
        return False
    salt, digest = stored.split("$")
    attempt = hashlib.scrypt(
        password.encode(), salt=bytes.fromhex(salt), n=2**14, r=8, p=1
    )
    # compare_digest takes the same time however much matches
    return hmac.compare_digest(attempt.hex(), digest)


def public_user(row):
    """A user row as a dict, without the password."""
    user = dict(row)
    del user["password"]
    return user


def get_user(conn, user_id):
    row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
    return public_user(row) if row else None


# Story 1: log in as resident, moderator, council officer or administrator
def register(conn, first_name, surname, email, password, account_type="resident"):
    cur = conn.execute(
        "INSERT INTO users (first_name, surname, email, password, account_type) "
        "VALUES (?, ?, ?, ?, ?)",
        (first_name, surname, email.lower(), hash_password(password), account_type),
    )
    conn.commit()
    return cur.lastrowid


def login(conn, email, password):
    """Returns the user as a dict (without the password), or None."""
    user = conn.execute(
        "SELECT * FROM users WHERE email = ?", (email.lower(),)
    ).fetchone()
    if user is None or not check_password(password, user["password"]):
        return None
    return public_user(user)


def create_session(conn, user_id):
    """Start a login session and return its random token."""
    token = secrets.token_urlsafe(32)
    conn.execute(
        "INSERT INTO sessions (token, user_id) VALUES (?, ?)", (token, user_id)
    )
    conn.commit()
    return token


def session_user(conn, token):
    """The user a token belongs to (without the password), or None."""
    user = conn.execute(
        "SELECT users.* FROM sessions JOIN users USING (user_id) WHERE token = ?",
        (token,),
    ).fetchone()
    return public_user(user) if user else None


def end_session(conn, token):
    conn.execute("DELETE FROM sessions WHERE token = ?", (token,))
    conn.commit()


# Story 2: report an issue
def report_issue(
    conn,
    user_id,
    category,
    description,
    street_name,
    postcode,
    desired_outcome=None,
    photo_path=None,
    latitude=None,
    longitude=None,
):
    cur = conn.execute(
        "INSERT INTO issues (user_id, category, description, desired_outcome, "
        "street_name, postcode, photo_path, latitude, longitude) "
        "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
        (
            user_id,
            category,
            description,
            desired_outcome,
            street_name,
            postcode,
            photo_path,
            latitude,
            longitude,
        ),
    )
    conn.execute(
        "INSERT INTO status_history (issue_id, user_id, new_status, seq) "
        f"VALUES (?, ?, 'reported', {NEXT_SEQ})",
        (cur.lastrowid, user_id),
    )
    conn.commit()
    return cur.lastrowid


# Story 3: search and filter issues
def search_issues(conn, keyword="", category=None, status=None):
    sql = "SELECT * FROM issues WHERE is_hidden = 0 AND description LIKE ?"
    params = [f"%{keyword}%"]
    if category:
        sql += " AND category = ?"
        params.append(category)
    if status:
        sql += " AND status = ?"
        params.append(status)
    return [dict(row) for row in conn.execute(sql, params)]


def list_moderation_queue(conn):
    rows = conn.execute(
        """
        SELECT issue_id, user_id, category, description, street_name, postcode,
               photo_path, status, created_at
        FROM issues
        WHERE is_hidden = 0 AND is_reviewed = 0
        ORDER BY created_at ASC, issue_id ASC"""
    )
    return [dict(row) for row in rows]


def mark_issue_compliant(conn, moderator_id, issue_id):
    require_moderator(conn, moderator_id)
    with conn:
        updated = conn.execute(
            "UPDATE issues SET is_reviewed = 1 "
            "WHERE issue_id = ? AND is_hidden = 0 AND is_reviewed = 0",
            (issue_id,),
        )
        if updated.rowcount:
            return issue_id

        issue = conn.execute(
            "SELECT is_hidden, is_reviewed FROM issues WHERE issue_id = ?",
            (issue_id,),
        ).fetchone()
        if issue is None:
            raise NotFoundError("Issue not found.")
        if issue["is_hidden"]:
            raise ValueError("Issue is hidden.")
        raise ValueError("Issue has already been reviewed.")


# Story 4: add to an issue's discussion
def add_post(conn, issue_id, user_id, post_type, text):
    cur = conn.execute(
        "INSERT INTO posts (issue_id, user_id, post_type, text, seq) "
        f"VALUES (?, ?, ?, ?, {NEXT_SEQ})",
        (issue_id, user_id, post_type, text),
    )
    conn.commit()
    return cur.lastrowid

def list_removed_issues(conn, user_id):
    rows = conn.execute(
        """
        SELECT decisions.decision_id, issues.issue_id,
               issues.street_name AS issue_title, issues.description,
               issues.category, issues.postcode, decisions.rule_number,
               decisions.reason AS moderator_comment,
               decisions.created_at AS removed_at,
               appeals.appeal_id, appeals.status AS appeal_status,
               appeals.reason AS appeal_reason,
               appeals.outcome_note AS appeal_outcome_note,
               appeals.created_at AS appeal_created_at,
               appeals.reviewed_at AS appeal_reviewed_at
        FROM moderation_decisions AS decisions
        JOIN issues ON issues.issue_id = decisions.issue_id
        LEFT JOIN appeals
            ON appeals.decision_id = decisions.decision_id
            AND appeals.user_id = ?
        WHERE issues.user_id = ?
          AND decisions.issue_id IS NOT NULL
          AND (issues.is_hidden = 1 OR appeals.appeal_id IS NOT NULL)
        ORDER BY decisions.created_at DESC, decisions.decision_id DESC""",
        (user_id, user_id),
    )
    return [dict(row) for row in rows]


# Story 5: council officer updates status, every change goes on the timeline
def update_status(conn, issue_id, user_id, new_status):
    user = conn.execute(
        "SELECT account_type FROM users WHERE user_id = ?", (user_id,)
    ).fetchone()
    if user is None or user["account_type"] != "council_officer":
        raise PermissionError("only council officers can update status")
    issue = conn.execute(
        "SELECT status FROM issues WHERE issue_id = ?", (issue_id,)
    ).fetchone()
    if issue is None:
        raise ValueError(f"issue {issue_id} not found")
    old = issue["status"]
    conn.execute(
        "UPDATE issues SET status = ? WHERE issue_id = ?", (new_status, issue_id)
    )
    conn.execute(
        "INSERT INTO status_history (issue_id, user_id, old_status, new_status, seq) "
        f"VALUES (?, ?, ?, ?, {NEXT_SEQ})",
        (issue_id, user_id, old, new_status),
    )
    conn.commit()


def get_timeline(conn, issue_id):
    rows = conn.execute(
        """
        SELECT h.seq, h.changed_at AS time, 'status' AS type,
               coalesce(h.old_status || ' -> ', '') || h.new_status AS detail,
               trim(u.first_name || ' ' || u.surname) AS actor,
               u.account_type AS role
        FROM status_history AS h
        JOIN users AS u ON u.user_id = h.user_id
        WHERE h.issue_id = ?
        UNION ALL
        SELECT p.seq, p.created_at, p.post_type, p.text,
               trim(u.first_name || ' ' || u.surname) AS actor,
               u.account_type AS role
        FROM posts AS p
        JOIN users AS u ON u.user_id = p.user_id
        WHERE p.issue_id = ? AND p.is_hidden = 0
        UNION ALL
        SELECT f.seq, f.created_at, 'duplicate_flagged',
               'Issue #' || f.issue_id || ' may be a duplicate of issue #'
               || f.duplicate_of,
               trim(u.first_name || ' ' || u.surname) AS actor,
               u.account_type AS role
        FROM duplicate_flags AS f
        JOIN users AS u ON u.user_id = f.flagged_by
        WHERE ? IN (f.issue_id, f.duplicate_of)
        UNION ALL
        SELECT f.review_seq, f.reviewed_at, 'duplicate_confirmed',
               'Issue #' || f.issue_id || ' is a duplicate of issue #'
               || f.duplicate_of,
               trim(u.first_name || ' ' || u.surname) AS actor,
               u.account_type AS role
        FROM duplicate_flags AS f
        JOIN users AS u ON u.user_id = f.reviewed_by
        WHERE ? IN (f.issue_id, f.duplicate_of) AND f.status = 'confirmed'
        ORDER BY seq""",
        (issue_id, issue_id, issue_id, issue_id),
    )
    return [dict(row) for row in rows]


def create_council_response(
    conn, issue_id, user_id, response, responsible_organisation, next_action
):
    """Save a council officer's response and return its new record ID."""
    cur = conn.execute(
        "INSERT INTO council_responses "
        "(issue_id, user_id, response, responsible_organisation, next_action) "
        "VALUES (?, ?, ?, ?, ?)",
        (issue_id, user_id, response, responsible_organisation, next_action),
    )
    conn.commit()
    return cur.lastrowid


def list_council_responses(conn, issue_id):
    rows = conn.execute(
        """
        SELECT response_id, issue_id, response, responsible_organisation,
               next_action, created_at
        FROM council_responses
        WHERE issue_id = ?
        ORDER BY response_id
        """,
        (issue_id,),
    )
    return [dict(row) for row in rows]


def get_council_response(conn, response_id):
    row = conn.execute(
        "SELECT * FROM council_responses WHERE response_id = ?", (response_id,)
    ).fetchone()
    return dict(row)


# Proposal file storage
def save_proposal_file(file, filename):
    """Save an uploaded proposal file to uploads/ and return the path to store.
    With FastAPI: save_proposal_file(f.file, f.filename)"""
    ext = os.path.splitext(filename)[1].lower()
    if ext not in (".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"):
        raise ValueError("file must be .pdf, .doc, .docx, .jpg, .jpeg or .png")
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    name = uuid.uuid4().hex + ext
    with open(os.path.join(UPLOAD_DIR, name), "wb") as out:
        shutil.copyfileobj(file, out)
    return "uploads/" + name


# Proposals: create, view, list
def create_proposal(
    conn,
    user_id,
    title,
    category,
    location,
    summary,
    description,
    affected_who,
    file_path=None,
):
    cur = conn.execute(
        "INSERT INTO proposals (user_id, title, category, location, summary, "
        "description, affected_who, file_path) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        (
            user_id,
            title,
            category,
            location,
            summary,
            description,
            affected_who,
            file_path,
        ),
    )
    conn.commit()
    return cur.lastrowid


DEMO_EMAIL = "demo.resident@example.com"


def demo_user(conn):
    """The resident that owns the fictional demo content in data_demo/seed_demo.py.
    Created on first use with a random password, so nobody can log in as it."""
    row = conn.execute(
        "SELECT user_id FROM users WHERE email = ?", (DEMO_EMAIL,)
    ).fetchone()
    if row:
        return row["user_id"]
    return register(conn, "Demo", "Resident", DEMO_EMAIL, uuid.uuid4().hex)


def get_proposal(conn, proposal_id):
    """Returns the proposal as a dict, or None if it doesn't exist."""
    row = conn.execute(
        "SELECT * FROM proposals WHERE proposal_id = ?", (proposal_id,)
    ).fetchone()
    return dict(row) if row else None


def list_proposals(conn, category=None, user_id=None, keyword=None):
    sql = "SELECT * FROM proposals WHERE 1=1"
    params = []
    if category:
        sql += " AND category = ?"
        params.append(category)
    if user_id:
        sql += " AND user_id = ?"
        params.append(user_id)
    if keyword and keyword.strip():
        search = f"%{keyword.strip()}%"
        sql += (
            " AND (title LIKE ? OR category LIKE ? OR location LIKE ? "
            "OR summary LIKE ? OR description LIKE ? OR affected_who LIKE ?)"
        )
        params.extend([search] * 6)
    sql += " ORDER BY created_at DESC"
    return [dict(row) for row in conn.execute(sql, params)]



def cast_vote(conn, issue_id, user_id):
    try:
        conn.execute(
            "INSERT INTO votes (issue_id, user_id) VALUES (?, ?)",
            (issue_id, user_id),
        )
    except sqlite3.IntegrityError:
        conn.rollback()
        return False
    conn.commit()
    return True


def remove_vote(conn, issue_id, user_id):
    conn.execute(
        "DELETE FROM votes WHERE issue_id = ? AND user_id = ?",
        (issue_id, user_id),
    )
    conn.commit()


def get_priority_ranking(conn):
    rows = conn.execute(
        """
        SELECT issues.*, count(votes.vote_id) AS votes
        FROM issues
        LEFT JOIN votes USING (issue_id)
        GROUP BY issues.issue_id
        ORDER BY votes DESC, issues.created_at ASC"""
    )
    return [dict(row) for row in rows]

# Appeals: a resident asks for a moderation decision on an issue to be reviewed
def create_appeal(conn, user_id, issue_id, reason):
    cur = conn.execute(
        "INSERT INTO appeals (user_id, issue_id, reason) VALUES (?, ?, ?)",
        (user_id, issue_id, reason),
    )
    conn.commit()
    return cur.lastrowid


def list_appeals(conn, user_id=None):
    """Newest first. Pass user_id to get only that user's appeals."""
    sql = "SELECT * FROM appeals"
    params = []
    if user_id is not None:
        sql += " WHERE user_id = ?"
        params.append(user_id)
    sql += " ORDER BY created_at DESC, appeal_id DESC"
    return [dict(row) for row in conn.execute(sql, params)]


def require_moderator(conn, user_id):
    user = conn.execute(
        "SELECT account_type FROM users WHERE user_id = ?", (user_id,)
    ).fetchone()
    if user is None or user["account_type"] not in MODERATOR_ROLES:
        raise PermissionError("only moderators and administrators can do this")


def require_visible_row(conn, column, row_id):
    table = HIDEABLE_TABLES[column]
    row = conn.execute(
        f"SELECT is_hidden FROM {table} WHERE {column} = ?", (row_id,)
    ).fetchone()
    if row is None:
        raise NotFoundError("Content not found.")
    if row["is_hidden"]:
        raise ValueError(f"{column} {row_id} is already hidden")


def set_hidden(conn, column, row_id, hidden):
    table = HIDEABLE_TABLES[column]
    conn.execute(
        f"UPDATE {table} SET is_hidden = ? WHERE {column} = ?", (int(hidden), row_id)
    )


def hide_issue(conn, moderator_id, issue_id, rule_number, reason):
    decision = {"moderator_id": moderator_id, "issue_id": issue_id,
                "rule_number": rule_number, "reason": reason}
    return hide_content(conn, "issue_id", decision)


def hide_post(conn, moderator_id, post_id, rule_number, reason):
    decision = {"moderator_id": moderator_id, "post_id": post_id,
                "rule_number": rule_number, "reason": reason}
    return hide_content(conn, "post_id", decision)


def hide_content(conn, column, decision):
    require_moderator(conn, decision["moderator_id"])
    require_visible_row(conn, column, decision[column])
    with conn:
        cur = conn.execute(
            f"INSERT INTO moderation_decisions (moderator_id, {column}, rule_number, "
            f"reason) VALUES (:moderator_id, :{column}, :rule_number, :reason)",
            decision,
        )
        set_hidden(conn, column, decision[column], True)
    return cur.lastrowid


def list_decisions(conn):
    rows = conn.execute(
        "SELECT * FROM moderation_decisions "
        "ORDER BY created_at DESC, decision_id DESC"
    )
    return [dict(row) for row in rows]


def appeal_decision(conn, user_id, decision_id, reason):
    target = find_decision_target(conn, decision_id)
    if target["author_id"] != user_id:
        raise PermissionError("only the author of the content can appeal")
    with conn:
        cur = conn.execute(
            "INSERT INTO appeals (user_id, issue_id, reason, decision_id) "
            "VALUES (?, ?, ?, ?)",
            (user_id, target["issue_id"], reason, decision_id),
        )
    return cur.lastrowid


def find_decision_target(conn, decision_id):
    target = conn.execute(
        """
        SELECT coalesce(issues.issue_id, posts.issue_id) AS issue_id,
               coalesce(issues.user_id, posts.user_id) AS author_id
        FROM moderation_decisions AS decisions
        LEFT JOIN issues ON issues.issue_id = decisions.issue_id
        LEFT JOIN posts ON posts.post_id = decisions.post_id
        WHERE decisions.decision_id = ?""",
        (decision_id,),
    ).fetchone()
    if target is None:
        raise NotFoundError("Decision not found.")
    return target


def accept_appeal(conn, reviewer_id, appeal_id, note):
    decision = find_open_appeal(conn, reviewer_id, appeal_id)
    column = "issue_id" if decision["issue_id"] is not None else "post_id"
    with conn:
        record_review(conn, {"appeal_id": appeal_id, "reviewed_by": reviewer_id,
                             "status": "accepted", "outcome_note": note})
        set_hidden(conn, column, decision[column], False)


def reject_appeal(conn, reviewer_id, appeal_id, note):
    find_open_appeal(conn, reviewer_id, appeal_id)
    with conn:
        record_review(conn, {"appeal_id": appeal_id, "reviewed_by": reviewer_id,
                             "status": "rejected", "outcome_note": note})


def find_open_appeal(conn, reviewer_id, appeal_id):
    """Return the decision behind a pending appeal this reviewer may judge."""
    require_moderator(conn, reviewer_id)
    appeal = conn.execute(
        "SELECT appeals.status, decisions.* FROM appeals "
        "LEFT JOIN moderation_decisions AS decisions USING (decision_id) "
        "WHERE appeals.appeal_id = ?",
        (appeal_id,),
    ).fetchone()
    if appeal is None or appeal["decision_id"] is None:
        raise NotFoundError("Appeal not found.")
    if appeal["moderator_id"] == reviewer_id:
        raise PermissionError("moderators cannot review appeals against themselves")
    if appeal["status"] != "pending":
        raise ValueError(f"appeal {appeal_id} has already been reviewed")
    return appeal


def record_review(conn, review):
    conn.execute(
        f"UPDATE appeals SET status = :status, reviewed_by = :reviewed_by, "
        f"outcome_note = :outcome_note, reviewed_at = {NOW} "
        f"WHERE appeal_id = :appeal_id",
        review,
    )



# Duplicates (story #28018): anyone signed in can flag a possible duplicate,
# and a moderator confirms it before the two issues are linked.
def flag_duplicate(conn, user_id, issue_id, duplicate_of, reason):
    if issue_id == duplicate_of:
        raise ValueError("an issue cannot be a duplicate of itself")
    require_visible_issues(conn, issue_id, duplicate_of)
    if already_flagged(conn, issue_id, duplicate_of):
        raise ValueError("these issues are already flagged as duplicates")
    with conn:
        cur = conn.execute(
            "INSERT INTO duplicate_flags (issue_id, duplicate_of, flagged_by, "
            f"reason, seq) VALUES (?, ?, ?, ?, {NEXT_SEQ})",
            (issue_id, duplicate_of, user_id, reason),
        )
    return cur.lastrowid


def require_visible_issues(conn, *issue_ids):
    for issue_id in issue_ids:
        row = conn.execute(
            "SELECT 1 FROM issues WHERE issue_id = ? AND is_hidden = 0", (issue_id,)
        ).fetchone()
        if row is None:
            raise NotFoundError("Issue not found.")


def already_flagged(conn, issue_a, issue_b):
    """True if the pair is pending or confirmed, in either direction."""
    open_flag = conn.execute(
        """
        SELECT 1 FROM duplicate_flags
        WHERE status <> 'rejected'
          AND ((issue_id = :a AND duplicate_of = :b)
            OR (issue_id = :b AND duplicate_of = :a))""",
        {"a": issue_a, "b": issue_b},
    ).fetchone()
    return open_flag is not None


def list_duplicate_flags(conn, status="pending"):
    """Flags with both issues described, oldest first so none wait too long."""
    rows = conn.execute(
        """
        SELECT f.flag_id, f.issue_id, f.duplicate_of, f.reason, f.status,
               f.created_at,
               trim(u.first_name || ' ' || u.surname) AS flagged_by,
               issue.street_name AS issue_street,
               issue.description AS issue_description,
               original.street_name AS original_street,
               original.description AS original_description
        FROM duplicate_flags AS f
        JOIN users AS u ON u.user_id = f.flagged_by
        JOIN issues AS issue ON issue.issue_id = f.issue_id
        JOIN issues AS original ON original.issue_id = f.duplicate_of
        WHERE f.status = ? AND issue.is_hidden = 0 AND original.is_hidden = 0
        ORDER BY f.created_at, f.flag_id""",
        (status,),
    )
    return [dict(row) for row in rows]


def confirm_duplicate(conn, reviewer_id, flag_id):
    find_open_flag(conn, reviewer_id, flag_id)
    with conn:
        conn.execute(
            "UPDATE duplicate_flags SET status = 'confirmed', reviewed_by = ?, "
            f"reviewed_at = {NOW}, review_seq = {NEXT_SEQ} WHERE flag_id = ?",
            (reviewer_id, flag_id),
        )


def reject_duplicate(conn, reviewer_id, flag_id):
    find_open_flag(conn, reviewer_id, flag_id)
    with conn:
        conn.execute(
            "UPDATE duplicate_flags SET status = 'rejected', reviewed_by = ?, "
            f"reviewed_at = {NOW} WHERE flag_id = ?",
            (reviewer_id, flag_id),
        )


def find_open_flag(conn, reviewer_id, flag_id):
    require_moderator(conn, reviewer_id)
    flag = conn.execute(
        "SELECT status FROM duplicate_flags WHERE flag_id = ?", (flag_id,)
    ).fetchone()
    if flag is None:
        raise NotFoundError("Duplicate flag not found.")
    if flag["status"] != "pending":
        raise ValueError(f"duplicate flag {flag_id} has already been reviewed")


def get_linked_issues(conn, issue_id):
    """Other issues flagged or confirmed as duplicates of this one."""
    rows = conn.execute(
        """
        SELECT other.issue_id, other.street_name, f.status, f.reason
        FROM duplicate_flags AS f
        JOIN issues AS other ON other.issue_id =
             CASE WHEN f.issue_id = :id THEN f.duplicate_of ELSE f.issue_id END
        WHERE :id IN (f.issue_id, f.duplicate_of)
          AND f.status <> 'rejected' AND other.is_hidden = 0
        ORDER BY f.flag_id""",
        {"id": issue_id},
    )
    return [dict(row) for row in rows]

if __name__ == "__main__":
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
    conn = connect()

    amira = register(conn, "Amira", "Khan", "amira@example.com", "pass123")
    ben = register(conn, "Ben", "Hughes", "ben@example.com", "pass123")
    officer = register(
        conn, "Oliver", "Grant", "officer@example.com", "pass123", "council_officer"
    )

    print("Logged in:", login(conn, "ben@example.com", "pass123")["first_name"])

    issue = report_issue(
        conn,
        amira,
        "Pothole",
        "Deep pothole by the bus stop",
        "Wivenhoe Road",
        "CO4 3SQ",
        "Fill it in",
        "uploads/pothole.jpg",
    )
    print("Search 'pothole':", len(search_issues(conn, "pothole")), "result")

    add_post(conn, issue, ben, "evidence", "It got bigger since Monday.")
    update_status(conn, issue, officer, "in_progress")

    print("\nTimeline:")
    for row in get_timeline(conn, issue):
        print(row["time"], row["type"], "-", row["detail"])
    conn.close()
