"""Issue-reporting workflow shared by the API layer."""

import os
from io import BytesIO

from fastapi import HTTPException, UploadFile

from app import db

ISSUE_CATEGORIES = {"pothole", "lighting", "litter", "other"}
MAX_ISSUE_PHOTO_BYTES = 5 * 1024 * 1024
ALLOWED_PHOTO_EXTENSIONS = {".jpg", ".jpeg", ".png"}
ALLOWED_PHOTO_CONTENT_TYPES = {"image/jpeg", "image/png"}


def validate_issue_fields(
    category: str,
    street_name: str,
    postcode: str,
    description: str,
    desired_outcome: str,
) -> tuple[str, str, str, str, str]:
    """Normalise and validate the required issue-report fields."""
    values = (
        category.strip().lower(),
        street_name.strip(),
        postcode.strip(),
        description.strip(),
        desired_outcome.strip(),
    )
    if values[0] not in ISSUE_CATEGORIES:
        raise HTTPException(status_code=422, detail="Choose a valid issue category.")
    if not all(values[1:]):
        raise HTTPException(status_code=422, detail="Complete all required fields.")
    return values


async def save_issue_photo(photo: UploadFile | None) -> str | None:
    """Validate and persist an optional issue photograph."""
    if photo is None or not photo.filename:
        return None

    extension = os.path.splitext(photo.filename)[1].lower()
    if extension not in ALLOWED_PHOTO_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Photo must be a JPG or PNG.")
    if photo.content_type not in ALLOWED_PHOTO_CONTENT_TYPES:
        raise HTTPException(status_code=415, detail="Upload a valid JPG or PNG image.")

    contents = await photo.read(MAX_ISSUE_PHOTO_BYTES + 1)
    if len(contents) > MAX_ISSUE_PHOTO_BYTES:
        raise HTTPException(status_code=413, detail="Photo must be 5 MB or smaller.")
    if not contents:
        raise HTTPException(status_code=422, detail="The selected photo is empty.")

    return db.save_photo(BytesIO(contents), photo.filename)


def create_issue_report(
    conn,
    *,
    user_id: int,
    category: str,
    street_name: str,
    postcode: str,
    description: str,
    desired_outcome: str,
    latitude: float | None = None,
    longitude: float | None = None,
) -> dict:
    """Validate and store a new issue report, returning the created row."""
    category, street_name, postcode, description, desired_outcome = (
        validate_issue_fields(
            category, street_name, postcode, description, desired_outcome
        )
    )
    issue_id = db.report_issue(
        conn,
        user_id,
        category,
        description,
        street_name,
        postcode,
        desired_outcome,
        latitude=latitude,
        longitude=longitude,
    )
    row = conn.execute("SELECT * FROM issues WHERE issue_id = ?", (issue_id,)).fetchone()
    return dict(row)


async def attach_issue_photo(
    conn, *, issue_id: int, user_id: int, photo: UploadFile
) -> dict:
    """Attach a photo to an issue the resident reported, returning the updated row."""
    issue = conn.execute(
        "SELECT user_id, photo_path FROM issues WHERE issue_id = ? AND is_hidden = 0",
        (issue_id,),
    ).fetchone()
    if issue is None:
        raise HTTPException(status_code=404, detail="Issue not found.")
    if issue["user_id"] != user_id:
        raise HTTPException(
            status_code=403, detail="You can only add a photo to your own report."
        )
    if issue["photo_path"]:
        raise HTTPException(status_code=409, detail="This report already has a photo.")

    photo_path = await save_issue_photo(photo)
    if photo_path is None:
        raise HTTPException(status_code=422, detail="Choose a photo to upload.")

    try:
        conn.execute(
            "UPDATE issues SET photo_path = ? WHERE issue_id = ?",
            (photo_path, issue_id),
        )
        conn.commit()
    except Exception:
        try:
            os.remove(os.path.join(db.BACKEND_DIR, photo_path))
        except OSError:
            pass
        raise

    row = conn.execute("SELECT * FROM issues WHERE issue_id = ?", (issue_id,)).fetchone()
    return dict(row)
