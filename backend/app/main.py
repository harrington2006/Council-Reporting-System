import os
import sqlite3
from datetime import datetime
from typing import Annotated, Literal, get_args

from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, StringConstraints, model_validator

from fastapi import File, UploadFile
from fastapi.staticfiles import StaticFiles

from app import db
from app.services.issues import (
    ISSUE_CATEGORIES,
    attach_issue_photo,
    create_issue_report,
)

app = FastAPI(title="CIVICLENS API")
os.makedirs(db.UPLOAD_DIR, exist_ok=True)
app.mount(
    "/uploads",
    StaticFiles(directory=db.UPLOAD_DIR),
    name="uploads",
)

# Text with surrounding spaces removed; must not be blank.
Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]

# Generic


@app.get("/")
async def root():
    return {"message": "Welcome to CIVICLENS API"}


@app.get("/api/health")
async def health_check():
    return {"status": "healthy"}


# Authentication

auth_router = APIRouter(prefix="/api/auth", tags=["Authentication"])


class RegisterIn(BaseModel):
    first_name: Text
    surname: Text
    email: EmailStr
    password: Annotated[str, StringConstraints(min_length=8)]


class LoginIn(BaseModel):
    email: str
    password: str


# Reads "Authorization: Bearer <token>"; auto_error=False so we can answer 401 ourselves.
bearer = HTTPBearer(auto_error=False)


def get_token(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
) -> str:
    if credentials is None:
        raise HTTPException(status_code=401, detail="Log in to continue.")
    return credentials.credentials


def current_user(token: str = Depends(get_token), conn=Depends(db.get_db)):
    """Route dependency: the logged-in user, or 401."""
    user = db.session_user(conn, token)
    if user is None:
        raise HTTPException(status_code=401, detail="Log in to continue.")
    return user


def require_role(*roles):
    """Route dependency: the logged-in user if their role is allowed, else 403."""

    def check(user=Depends(current_user)):
        if user["account_type"] not in roles:
            raise HTTPException(
                status_code=403, detail="Your account cannot do this."
            )
        return user

    return check


# Reporting issues, posting in discussions and submitting proposals.
resident_only = require_role("resident")
# Council officers deal with responses, not moderation, so they don't see appeals.
can_view_appeals = require_role("resident", "moderator", "administrator")
moderators_only = require_role("moderator", "administrator")


@auth_router.post("/register", status_code=201)
def register(details: RegisterIn, conn=Depends(db.get_db)):
    # Self-registered accounts are always residents; other roles are set up by staff.
    try:
        user_id = db.register(
            conn,
            details.first_name,
            details.surname,
            details.email,
            details.password,
        )
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409, detail="An account with this email already exists."
        )
    row = conn.execute("SELECT * FROM users WHERE user_id = ?", (user_id,)).fetchone()
    return db.public_user(row)


@auth_router.post("/login")
def login(details: LoginIn, conn=Depends(db.get_db)):
    user = db.login(conn, details.email, details.password)
    if user is None:
        raise HTTPException(status_code=401, detail="Wrong email or password.")
    return {"token": db.create_session(conn, user["user_id"]), "user": user}


@auth_router.post("/logout", status_code=204)
def logout(
    token: str = Depends(get_token),
    user=Depends(current_user),  # unknown tokens get 401
    conn=Depends(db.get_db),
):
    db.end_session(conn, token)


# User Routes

user_router = APIRouter(prefix="/api/users", tags=["Users"])


@user_router.get("/me")
def get_current_user(user=Depends(current_user)):
    return user


@user_router.get("/{user_id}")
async def get_user(user_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


@user_router.patch("/me")
async def update_profile():
    raise HTTPException(status_code=501, detail="Not implemented")


# Issue Routes

issue_router = APIRouter(prefix="/api/issues", tags=["Issues"])

IssueStatus = Literal["reported", "acknowledged", "in_progress", "resolved", "closed"]


class StatusUpdateIn(BaseModel):
    status: IssueStatus


@issue_router.get("/")
def get_issues(
    keyword: str = "",
    category: str | None = None,
    status: str | None = None,
    conn=Depends(db.get_db),
):
    if category is not None:
        category = category.strip().lower()
        if category not in ISSUE_CATEGORIES:
            raise HTTPException(
                status_code=422, detail="Choose a valid issue category."
            )
    if status is not None:
        status = status.strip().lower()
        if status not in get_args(IssueStatus):
            raise HTTPException(status_code=422, detail="Choose a valid issue status.")
    return db.search_issues(
        conn,
        keyword=keyword,
        category=category,
        status=status,
    )


class IssueIn(BaseModel):
    category: str
    street_name: str
    postcode: str
    description: str
    desired_outcome: str


@issue_router.post("/", status_code=201)
def create_issue(
    issue: IssueIn,
    user=Depends(resident_only),
    conn=Depends(db.get_db),
):
    return create_issue_report(conn, user_id=user["user_id"], **issue.model_dump())


@issue_router.post("/{issue_id}/photo")
async def upload_issue_photo(
    issue_id: int,
    photo: UploadFile = File(),
    user=Depends(resident_only),
    conn=Depends(db.get_db),
):
    return await attach_issue_photo(
        conn, issue_id=issue_id, user_id=user["user_id"], photo=photo
    )


@issue_router.get("/removed")
def get_removed_issues(user=Depends(resident_only), conn=Depends(db.get_db)):
    return db.list_removed_issues(conn, user["user_id"])


@issue_router.get("/{issue_id}")
def get_issue(issue_id: int, user=Depends(current_user), conn=Depends(db.get_db)):
    row = conn.execute(
        """
        SELECT i.*, u.first_name, u.surname
        FROM issues AS i
        JOIN users AS u ON u.user_id = i.user_id
        WHERE i.issue_id = ? AND i.is_hidden = 0
        """,
        (issue_id,),
    ).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Issue not found.")

    issue = dict(row)
    issue["reported_by"] = f"{issue.pop('first_name')} {issue.pop('surname')}".strip()
    issue["votes"] = conn.execute(
        "SELECT COUNT(*) AS count FROM votes WHERE issue_id = ?", (issue_id,)
    ).fetchone()["count"]
    issue["has_voted"] = (
        conn.execute(
            "SELECT 1 FROM votes WHERE issue_id = ? AND user_id = ?",
            (issue_id, user["user_id"]),
        ).fetchone()
        is not None
    )
    issue["timeline"] = db.get_timeline(conn, issue_id)
    issue["linked_issues"] = db.get_linked_issues(conn, issue_id)
    return issue


@issue_router.get("/{issue_id}/timeline")
def get_issue_timeline(issue_id: int, conn=Depends(db.get_db)):
    issue = conn.execute(
        "SELECT 1 FROM issues WHERE issue_id = ? AND is_hidden = 0",
        (issue_id,),
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")
    return db.get_timeline(conn, issue_id)


@issue_router.patch("/{issue_id}")
def update_issue_status(
    issue_id: int,
    details: StatusUpdateIn,
    user=Depends(require_role("council_officer")),
    conn=Depends(db.get_db),
):
    # db.update_status also records the change on the issue's timeline.
    try:
        db.update_status(conn, issue_id, user["user_id"], details.status)
    except ValueError:
        raise HTTPException(status_code=404, detail="Issue not found.")
    return {"issue_id": issue_id, "status": details.status}


# Discussion routes

discussion_router = APIRouter(prefix="/api/issues", tags=["Discussion"])


class DiscussionPostIn(BaseModel):
    post_type: Literal["proposal", "question", "evidence", "concern"]
    text: Text


def require_discussion_issue(conn, issue_id: int):
    issue = conn.execute(
        "SELECT 1 FROM issues WHERE issue_id = ? AND is_hidden = 0", (issue_id,)
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")


@discussion_router.get("/{issue_id}/comments")
def get_comments(issue_id: int, conn=Depends(db.get_db)):
    require_discussion_issue(conn, issue_id)
    posts = conn.execute(
        """
        SELECT p.post_id, p.post_type, p.text, p.created_at,
               u.first_name, u.surname, u.account_type
        FROM posts AS p
        JOIN users AS u ON u.user_id = p.user_id
        WHERE p.issue_id = ? AND p.is_hidden = 0
        ORDER BY p.seq
        """,
        (issue_id,),
    )
    result = []
    for row in posts:
        post = dict(row)
        post["author"] = f"{post.pop('first_name')} {post.pop('surname')}".strip()
        result.append(post)
    return result


@discussion_router.post("/{issue_id}/comments", status_code=201)
def create_comment(
    issue_id: int,
    post: DiscussionPostIn,
    user=Depends(resident_only),
    conn=Depends(db.get_db),
):
    require_discussion_issue(conn, issue_id)
    post_id = db.add_post(conn, issue_id, user["user_id"], post.post_type, post.text)
    return {"post_id": post_id, **post.model_dump()}


# Voting routes

vote_router = APIRouter(prefix="/api/issues", tags=["Voting"])


@vote_router.post("/{issue_id}/votes")
def vote_on_issue(
    issue_id: int,
    user=Depends(resident_only),
    conn=Depends(db.get_db),
):
    issue = conn.execute(
        "SELECT 1 FROM issues WHERE issue_id = ? AND is_hidden = 0",
        (issue_id,),
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")
    db.cast_vote(conn, issue_id, user["user_id"])
    return {
        "votes": conn.execute(
            "SELECT COUNT(*) AS count FROM votes WHERE issue_id = ?", (issue_id,)
        ).fetchone()["count"],
        "has_voted": True,
    }

@vote_router.delete("/{issue_id}/votes")
def remove_vote(
    issue_id: int,
    user=Depends(resident_only),
    conn=Depends(db.get_db),
):
    issue = conn.execute(
        "SELECT 1 FROM issues WHERE issue_id = ? AND is_hidden = 0",
        (issue_id,),
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")
    db.remove_vote(conn, issue_id, user["user_id"])
    return {
        "votes": conn.execute(
            "SELECT COUNT(*) AS count FROM votes WHERE issue_id = ?", (issue_id,)
        ).fetchone()["count"],
        "has_voted": False,
    }


# Moderation routes

moderation_router = APIRouter(prefix="/api/moderation", tags=["Moderation"])


@moderation_router.post("/flags")
async def flag_issue():
    raise HTTPException(status_code=501, detail="Not implemented")


@moderation_router.get("/flags")
async def get_flags():
    raise HTTPException(status_code=501, detail="Not implemented")


@moderation_router.patch("/flags/{flag_id}")
async def review_flag(flag_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


@moderation_router.get("/appeals")
def get_appeals(user=Depends(can_view_appeals), conn=Depends(db.get_db)):
    # Residents see their own appeals; moderators and administrators see all.
    if user["account_type"] == "resident":
        return db.list_appeals(conn, user_id=user["user_id"])
    return db.list_appeals(conn)


class DecisionIn(BaseModel):
    issue_id: int | None = None
    post_id: int | None = None
    rule_number: Literal[1, 2, 3, 4]
    reason: Text

    @model_validator(mode="after")
    def one_target(self):
        if (self.issue_id is None) == (self.post_id is None):
            raise ValueError("Choose either an issue or a post.")
        return self


class CompliantReviewIn(BaseModel):
    issue_id: int


class AppealIn(BaseModel):
    decision_id: int
    reason: Text


class ReviewIn(BaseModel):
    outcome: Literal["accepted", "rejected"]
    note: Text


REVIEWS = {"accepted": db.accept_appeal, "rejected": db.reject_appeal}


def run_moderation(action, *args):
    """Run a db moderation action, turning its errors into HTTP answers."""
    try:
        return action(*args)
    except PermissionError:
        raise HTTPException(status_code=403, detail="Your account cannot do this.")
    except db.NotFoundError as error:
        raise HTTPException(status_code=404, detail=str(error))
    except (ValueError, sqlite3.IntegrityError):
        raise HTTPException(status_code=409, detail="This has already been done.")


@moderation_router.get("/queue")
def get_moderation_queue(user=Depends(moderators_only), conn=Depends(db.get_db)):
    return db.list_moderation_queue(conn)


@moderation_router.post("/reviews", status_code=201)
def review_compliant_issue(
    review: CompliantReviewIn,
    user=Depends(moderators_only),
    conn=Depends(db.get_db),
):
    issue_id = run_moderation(
        db.mark_issue_compliant, conn, user["user_id"], review.issue_id
    )
    return {"issue_id": issue_id, "status": "compliant"}


@moderation_router.post("/decisions", status_code=201)
def hide_content(
    decision: DecisionIn, user=Depends(moderators_only), conn=Depends(db.get_db)
):
    if decision.issue_id is not None:
        hide, target = db.hide_issue, decision.issue_id
    else:
        hide, target = db.hide_post, decision.post_id
    decision_id = run_moderation(
        hide, conn, user["user_id"], target, decision.rule_number, decision.reason
    )
    return {"decision_id": decision_id}


@moderation_router.get("/decisions")
def get_decisions(user=Depends(moderators_only), conn=Depends(db.get_db)):
    return db.list_decisions(conn)


@moderation_router.post("/appeals", status_code=201)
def submit_appeal(
    appeal: AppealIn, user=Depends(current_user), conn=Depends(db.get_db)
):
    appeal_id = run_moderation(
        db.appeal_decision, conn, user["user_id"], appeal.decision_id, appeal.reason
    )
    return {"appeal_id": appeal_id}


@moderation_router.patch("/appeals/{appeal_id}")
def review_appeal(
    appeal_id: int,
    review: ReviewIn,
    user=Depends(moderators_only),
    conn=Depends(db.get_db),
):
    review_action = REVIEWS[review.outcome]
    run_moderation(review_action, conn, user["user_id"], appeal_id, review.note)
    return {"appeal_id": appeal_id, "status": review.outcome}


# Duplicate routes (story #28018)

duplicate_router = APIRouter(prefix="/api/duplicates", tags=["Duplicates"])
# Matches who can open the Duplicates page; only moderators can review.
can_view_duplicates = require_role("moderator", "council_officer", "administrator")


class DuplicateFlagIn(BaseModel):
    issue_id: int
    duplicate_of: int
    reason: Text

    @model_validator(mode="after")
    def different_issues(self):
        if self.issue_id == self.duplicate_of:
            raise ValueError("An issue cannot be a duplicate of itself.")
        return self


class DuplicateReviewIn(BaseModel):
    outcome: Literal["confirmed", "rejected"]


DUPLICATE_REVIEWS = {
    "confirmed": db.confirm_duplicate,
    "rejected": db.reject_duplicate,
}


@duplicate_router.post("/", status_code=201)
def flag_duplicate(
    flag: DuplicateFlagIn, user=Depends(current_user), conn=Depends(db.get_db)
):
    flag_id = run_moderation(
        db.flag_duplicate,
        conn,
        user["user_id"],
        flag.issue_id,
        flag.duplicate_of,
        flag.reason,
    )
    return {"flag_id": flag_id, "status": "pending"}


@duplicate_router.get("/")
def get_duplicate_flags(user=Depends(can_view_duplicates), conn=Depends(db.get_db)):
    return db.list_duplicate_flags(conn)


@duplicate_router.patch("/{flag_id}")
def review_duplicate(
    flag_id: int,
    review: DuplicateReviewIn,
    user=Depends(moderators_only),
    conn=Depends(db.get_db),
):
    run_moderation(
        DUPLICATE_REVIEWS[review.outcome], conn, user["user_id"], flag_id
    )
    return {"flag_id": flag_id, "status": review.outcome}


# Council response routes

response_router = APIRouter(prefix="/api/issues", tags=["Council Responses"])


class CouncilResponseIn(BaseModel):
    response: Text
    responsible_organisation: Text
    next_action: Text


@response_router.get("/{issue_id}/responses")
def get_responses(issue_id: int, conn=Depends(db.get_db)):
    issue = conn.execute(
        "SELECT 1 FROM issues WHERE issue_id = ?", (issue_id,)
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")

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


@response_router.post("/{issue_id}/responses", status_code=201)
def create_response(
    issue_id: int,
    details: CouncilResponseIn,
    user=Depends(require_role("council_officer")),
    conn=Depends(db.get_db),
):
    issue = conn.execute(
        "SELECT 1 FROM issues WHERE issue_id = ?", (issue_id,)
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")

    response_id = db.create_council_response(
        conn,
        issue_id,
        user["user_id"],
        details.response,
        details.responsible_organisation,
        details.next_action,
    )
    saved = conn.execute(
        "SELECT * FROM council_responses WHERE response_id = ?", (response_id,)
    ).fetchone()
    return dict(saved)


# Dashboard routes

dashboard_router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@dashboard_router.get("/")
def get_dashboard(conn=Depends(db.get_db)):
    public_issues = conn.execute(
        "SELECT * FROM issues WHERE is_hidden = 0"
    ).fetchall()
    issues = [dict(issue) for issue in public_issues]
    unresolved = [
        issue
        for issue in issues
        if issue["status"] not in {"resolved", "closed"}
    ]
    resolved_count = len(issues) - len(unresolved)

    theme_rows = conn.execute(
        """
        SELECT category, COUNT(*) AS count
        FROM issues
        WHERE is_hidden = 0
        GROUP BY category
        ORDER BY count DESC, category ASC
        """
    ).fetchall()
    themes = [
        {"category": row["category"], "count": row["count"]}
        for row in theme_rows
    ]

    response_rows = conn.execute(
        """
        SELECT i.issue_id, i.created_at,
               MIN(r.created_at) AS first_response_at
        FROM issues i
        JOIN council_responses r ON r.issue_id = i.issue_id
        WHERE i.is_hidden = 0
        GROUP BY i.issue_id
        """
    ).fetchall()
    response_days = []
    for row in response_rows:
        created = datetime.fromisoformat(str(row["created_at"]).replace(" ", "T"))
        responded = datetime.fromisoformat(
            str(row["first_response_at"]).replace(" ", "T")
        )
        response_days.append(max(0.0, (responded - created).total_seconds() / 86400))

    average_response_days = (
        round(sum(response_days) / len(response_days), 1)
        if response_days
        else None
    )
    unresolved_sorted = sorted(
        unresolved,
        key=lambda issue: issue["created_at"],
        reverse=True,
    )

    return {
        "total_reports": len(issues),
        "unresolved_issues": len(unresolved),
        "resolved_closed": resolved_count,
        "average_response_days": average_response_days,
        "themes": themes,
        "issue_themes": themes,
        "unresolved": unresolved_sorted[:5],
    }


# Proposal routes

proposal_router = APIRouter(prefix="/api/proposals", tags=["Proposals"])


class ProposalIn(BaseModel):
    title: Text
    category: Text
    location: Text
    summary: Text
    description: Text
    affected_who: Text


@proposal_router.get("/")
def get_proposals(keyword: str = "", conn=Depends(db.get_db)):
    return db.list_proposals(conn, keyword=keyword)


@proposal_router.post("/", status_code=201)
def create_proposal(
    proposal: ProposalIn, user=Depends(resident_only), conn=Depends(db.get_db)
):
    proposal_id = db.create_proposal(conn, user["user_id"], **proposal.model_dump())
    return db.get_proposal(conn, proposal_id)


# Register all routers

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(issue_router)
app.include_router(discussion_router)
app.include_router(vote_router)
app.include_router(moderation_router)
app.include_router(duplicate_router)
app.include_router(response_router)
app.include_router(dashboard_router)
app.include_router(proposal_router)
