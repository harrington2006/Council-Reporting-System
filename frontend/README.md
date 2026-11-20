# CIVICLENS frontend

React and TypeScript interface built with Vite and Tailwind CSS. See the [project README](../README.md) for the application overview.

## Requirements

- Node.js 24 or later and npm.
- Python 3.15 or later and uv to run the backend.

## Install frontend dependencies

Run from the `frontend/` folder:

```sh
npm ci
```

This installs the versions recorded in `package-lock.json`.

## Run locally

Start the API in one terminal, from the project root:

```sh
uv run --locked --project backend uvicorn main:app --app-dir backend --host 127.0.0.1 --port 8000
```

uv installs the backend dependencies using `backend/pyproject.toml` and `backend/uv.lock`.

In a second terminal, from `frontend/`:

```sh
npm run dev
```

Open the URL printed by Vite. Frontend requests use `/api`; the development server forwards them to `http://127.0.0.1:8000`. Keep both servers running when using features that need the API.

## Checks and production build

Run from `frontend/`:

```sh
npm test          # run frontend unit tests
npm run lint      # check code with ESLint
npm run build     # type-check and build into dist/
npm run preview   # preview the production build locally
```

Production hosting must also route `/api` requests to the backend.

Run the backend tests from the project root:

```sh
uv run --locked --project backend --with pytest==9.2.0 python -m pytest -c backend/pytest.ini backend -v
```

The `--with` option supplies pytest for the test run without changing the project's dependency files.
