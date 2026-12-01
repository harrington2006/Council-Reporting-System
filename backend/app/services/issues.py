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


async def create_issue_report(
    conn,
    *,
    category: str,
    street_name: str,
    postcode: str,
    description: str,
    desired_outcome: str,
    photo: UploadFile | None,
) -> dict:
    """Create a report and remove its uploaded photo if persistence fails."""
    category, street_name, postcode, description, desired_outcome = (
        validate_issue_fields(
            category, street_name, postcode, description, desired_outcome
        )
    )
    photo_path = await save_issue_photo(photo)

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
                os.remove(os.path.join(db.BACKEND_DIR, photo_path))
            except OSError:
                pass
        raise
