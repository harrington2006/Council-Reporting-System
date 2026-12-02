# CIVICLENS backend

FastAPI application and SQLite persistence layer for CIVICLENS.

## Requirements

The project currently targets Python 3.15 or later. The committed `uv.lock` is the
source of truth for the fully resolved dependency set.

From this directory:

```powershell
uv sync
uv run fastapi dev
```

The API is available at `http://127.0.0.1:8000`; interactive API documentation is
available at `/docs`.

## Tests

Install the development requirements and run the suite from this directory:

```powershell
uv pip install -r requirements-dev.txt
uv run pytest
```

## Demo data

Load the fictional, repeatable demo data with:

```powershell
source .venv/bin/activate
python -m data_demo.seed_demo
```

This also creates one demo login per role, all with the password `civiclens-demo`:
`sam@civiclens.local` (resident), `maya@civiclens.local` (moderator),
`jo@civiclens.local` (council officer) and `priya@civiclens.local` (administrator).

## Authentication

`POST /api/auth/login` returns a `token`. Send it on later requests as
`Authorization: Bearer <token>`; `GET /api/users/me` returns the logged-in user and
`POST /api/auth/logout` ends the session. Self-registration always creates a resident.
Passwords are stored salted and hashed, never in plain text.

The database is stored at `backend/civiclens.db`, and uploaded files are stored in
`backend/uploads/`. Both are local runtime data and should not be committed.
