from typing import Annotated, Literal

from fastapi import FastAPI, APIRouter, HTTPException, Depends
from pydantic import BaseModel, StringConstraints

from fastapi import File, Form, UploadFile
from io import BytesIO
import os


import db

app = FastAPI(title="CIVICLENS API")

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


@auth_router.post("/register")
async def register():
    raise HTTPException(status_code=501, detail="Not implemented")


@auth_router.post("/login")
async def login():
    raise HTTPException(status_code=501, detail="Not implemented")


@auth_router.post("/logout")
async def logout():
    raise HTTPException(status_code=501, detail="Not implemented")


# User Routes

user_router = APIRouter(prefix="/api/users", tags=["Users"])


@user_router.get("/me")
async def get_current_user():
    raise HTTPException(status_code=501, detail="Not implemented")


@user_router.get("/{user_id}")
async def get_user(user_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


@user_router.patch("/me")
async def update_profile():
    raise HTTPException(status_code=501, detail="Not implemented")


# Issue Routes

issue_router = APIRouter(prefix="/api/issues", tags=["Issues"])
ISSUE_CATEGORIES = {"pothole", "lighting", "litter", "other"}
MAX_ISSUE_PHOTO_BYTES = 5 * 1024 * 1024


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
            raise HTTPException(status_code=422, detail="Choose a valid issue category.")
    if status is not None:
        status = status.strip().lower()
        if status not in {"reported", "acknowledged", "in_progress", "resolved", "closed"}:
            raise HTTPException(status_code=422, detail="Choose a valid issue status.")
    return db.search_issues(
        conn,
        keyword=keyword,
        category=category,
        status=status,
    )


@issue_router.post("/", status_code=201)
async def create_issue(
    category: Annotated[str, Form()],
    street_name: Annotated[str, Form()],
    postcode: Annotated[str, Form()],
    description: Annotated[str, Form()],
    desired_outcome: Annotated[str, Form()],
    photo: UploadFile | None = File(default=None),
    conn=Depends(db.get_db),
):
    # Temporary, matching the existing proposals route: backend authentication
    # is not implemented yet, so reports are linked to a shared demo resident.
    category = category.strip().lower()
    street_name = street_name.strip()
    postcode = postcode.strip()
    description = description.strip()
    desired_outcome = desired_outcome.strip()

    if category not in ISSUE_CATEGORIES:
        raise HTTPException(status_code=422, detail="Choose a valid issue category.")
    if not all((street_name, postcode, description, desired_outcome)):
        raise HTTPException(status_code=422, detail="Complete all required fields.")

    photo_path = None
    if photo is not None and photo.filename:
        extension = os.path.splitext(photo.filename)[1].lower()
        if extension not in {".jpg", ".jpeg", ".png"}:
            raise HTTPException(status_code=415, detail="Photo must be a JPG or PNG.")
        if photo.content_type not in {"image/jpeg", "image/png"}:
            raise HTTPException(
                status_code=415, detail="Upload a valid JPG or PNG image."
            )

        contents = await photo.read(MAX_ISSUE_PHOTO_BYTES + 1)
        if len(contents) > MAX_ISSUE_PHOTO_BYTES:
            raise HTTPException(
                status_code=413, detail="Photo must be 5 MB or smaller."
            )
        if not contents:
            raise HTTPException(status_code=422, detail="The selected photo is empty.")
        photo_path = db.save_photo(BytesIO(contents), photo.filename)

    try:
        user_id = db.demo_user(conn)
        issue_id = db.report_issue(
            conn,
            user_id,
            category,
            description,
            street_name,
            postcode,
            desired_outcome,
            photo_path,
        )
        row = conn.execute(
            "SELECT * FROM issues WHERE issue_id = ?", (issue_id,)
        ).fetchone()
        return dict(row)
    except Exception:
        if photo_path:
            try:
                os.remove(os.path.join(db.BASE_DIR, photo_path))
            except OSError:
                pass
        raise


@issue_router.get("/{issue_id}")
async def get_issue(issue_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


@issue_router.patch("/{issue_id}")
async def update_issue(issue_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


@issue_router.get("/{issue_id}/timeline")
async def get_issue_timeline(issue_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


# Discussion routes

discussion_router = APIRouter(prefix="/api/issues", tags=["Discussion"])


class DiscussionPostIn(BaseModel):
    post_type: Literal["proposal", "question", "evidence", "concern"]
    text: Text


def require_discussion_issue(conn, issue_id: int):
    issue = conn.execute(
        "SELECT 1 FROM issues WHERE issue_id = ?", (issue_id,)
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")


@discussion_router.get("/{issue_id}/comments")
def get_comments(issue_id: int, conn=Depends(db.get_db)):
    require_discussion_issue(conn, issue_id)
    posts = conn.execute(
        "SELECT post_id, post_type, text FROM posts WHERE issue_id = ? ORDER BY seq",
        (issue_id,),
    )
    return [dict(post) for post in posts]


@discussion_router.post("/{issue_id}/comments", status_code=201)
def create_comment(issue_id: int, post: DiscussionPostIn, conn=Depends(db.get_db)):
    require_discussion_issue(conn, issue_id)
    # Match report and proposal creation until backend authentication exists.
    user_id = db.demo_user(conn)
    post_id = db.add_post(conn, issue_id, user_id, post.post_type, post.text)
    return {"post_id": post_id, **post.model_dump()}


# Voting routes

vote_router = APIRouter(prefix="/api/issues", tags=["Voting"])


@vote_router.post("/{issue_id}/votes")
async def vote_on_issue(issue_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


@vote_router.delete("/{issue_id}/votes")
async def remove_vote(issue_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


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


@moderation_router.post("/appeals")
async def submit_appeal():
    raise HTTPException(status_code=501, detail="Not implemented")


# Council response routes

response_router = APIRouter(prefix="/api/issues", tags=["Council Responses"])


@response_router.get("/{issue_id}/responses")
async def get_responses(issue_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


@response_router.post("/{issue_id}/responses")
async def create_response(issue_id: int):
    raise HTTPException(status_code=501, detail="Not implemented")


# Dashboard routes

dashboard_router = APIRouter(prefix="/api/dashboard", tags=["Dashboard"])


@dashboard_router.get("/")
async def get_dashboard():
    raise HTTPException(status_code=501, detail="Not implemented")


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
def create_proposal(proposal: ProposalIn, conn=Depends(db.get_db)):
    # Swap for the logged-in user once login reaches the backend.
    user_id = db.demo_user(conn)
    proposal_id = db.create_proposal(conn, user_id, **proposal.model_dump())
    return db.get_proposal(conn, proposal_id)


# Register all routers

app.include_router(auth_router)
app.include_router(user_router)
app.include_router(issue_router)
app.include_router(discussion_router)
app.include_router(vote_router)
app.include_router(moderation_router)
app.include_router(response_router)
app.include_router(dashboard_router)
app.include_router(proposal_router)
