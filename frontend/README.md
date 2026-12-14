# CIVICLENS frontend

React and TypeScript interface built with Vite and Tailwind CSS. See the [project README](../README.md) for the application overview.

## Folder conventions

| Folder | Purpose |
| --- | --- |
| `src/lib/constants/` | Domain labels and option lists, re-exported from `index.ts` |
| `src/lib/validations/` | Zod schemas and inferred types |
| `src/lib/data/` | Read-only GET functions and response types |
| `src/actions/` | POST, PUT, PATCH, and DELETE mutations |
| `src/lib/` | Formatting, utilities, and small pure helpers |
| `src/hooks/` | Hooks shared by multiple pages or the layout |
| `src/components/` | Components shared by multiple pages; `ui/` contains shadcn components |
| `src/layout/` | Application shell and navbar |
| `src/auth/` | Authentication provider, context, guard, and hook |
| `src/pages/<route>/` | Route page and code used only by that page |
| `src/types.ts` | Shared types |

Components, hooks, and helpers are promoted to shared folders only when a
second page needs them. Dependencies flow one way: pages -> components/hooks/lib/actions;
components, hooks, and lib never import from pages. All file names use kebab-case.

## Requirements

- Node.js 24 or later and npm.
- Python 3.15 or later for the backend.

Python examples below use Windows PowerShell. Run them from the project root.

## Install frontend dependencies

From the `frontend/` folder:

```sh
npm ci
```

This installs the versions recorded in `package-lock.json`.

## Install backend dependencies

Create a virtual environment, then install the backend packages. `backend/requirements-dev.txt` installs the application packages from `backend/requirements.txt` plus the test tools. `--only-binary=:all:` uses prebuilt packages and fails rather than compiling source packages.

```powershell
py -3.15 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install --only-binary=:all: -r backend/requirements-dev.txt
```

### If you already have a virtual environment

Keep it if it uses Python 3.15 or later. Install into that environment using its own Python executable. For example, if it is named `.venv` at the project root:

```powershell
.\.venv\Scripts\python.exe --version
.\.venv\Scripts\python.exe -m pip install --only-binary=:all: -r backend/requirements-dev.txt
```

If your environment is elsewhere, substitute its path. Do not install into the global Python environment. If it uses an older Python version, create a new environment with the setup command above.

Activation is optional because these commands use the environment's Python directly. In VS Code, use **Python: Select Interpreter** and select that same executable.

The current Windows/Python 3.15 setup uses prebuilt packages and does not need C++ Build Tools.

## Run locally

Start the API from the project root:

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

If you kept an existing environment, use its Python executable instead. The first time, also load the demo data and logins described in the [demo walkthrough](../README.md#demo-walkthrough); without them the **Demo Access** sign-in buttons cannot log in.

In a second terminal, from `frontend/`:

```sh
npm run dev
```

Open the URL printed by Vite. Frontend requests use `/api`; the development server forwards them to `http://127.0.0.1:8000`. Keep both servers running when using features that need the API.

## Checks and production build

From `frontend/`:

```sh
npm test          # run frontend unit tests
npm run lint      # check code with ESLint
npm run build     # type-check and build into dist/
npm run preview   # preview the production build locally
```

Production hosting must also route `/api` requests to the backend.

Run the backend tests from the project root, using your chosen environment:

```powershell
.\backend\.venv\Scripts\python.exe -m pytest -c backend/pytest.ini backend -v
```

## Updating backend dependencies

`backend/requirements.txt` lists the backend application packages; `backend/requirements-dev.txt` adds the test tools. Keep versions pinned and preserve platform markers when updating it. Verify changes in a fresh Python 3.15 environment using the installation command above, then run `python -m pip check` and the backend tests with that environment's Python executable. This checks that the packages work together and can be installed without source compilation.

## Run CIVICLENS as an Electron desktop app

Electron runs the compiled React frontend in a native desktop window. The FastAPI
backend remains a separate local process, using the same setup and port as the
browser version.

Install the additional Electron development dependencies after pulling this change:

```sh
npm install
```

Start the backend in a separate terminal from the project root (same as the normal
local setup):

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

For Electron development with Vite hot reload, from `frontend/` run:

```sh
npm run electron:dev
```

For the compiled desktop frontend, build it and launch Electron:

```sh
npm run build
npm run electron:run
```

To create a platform installer/package:

```sh
npm run electron:package
```

Electron Builder writes distributables to `frontend/release/`. Build on the target
operating system for its native installer (Windows NSIS, macOS DMG or Linux AppImage).
The installer contains the frontend only; users must still start the local FastAPI
backend separately. The Electron window connects to `http://127.0.0.1:8000`.

The renderer uses a restricted preload bridge, context isolation and disabled Node.js
integration. In Electron it uses hash-based navigation so refreshing a nested route
continues to work from the packaged `file://` build. Browser development continues
to use normal browser history and the Vite `/api` proxy.
