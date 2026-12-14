# CIVICLENS

## CE320 Group 8 — Local Issue Reporting and Discussion Platform

CIVICLENS is a web application where residents can report local problems, discuss possible solutions and follow each issue through to resolution. It is designed to make community concerns easier to raise, understand, prioritise and track.

Examples include potholes, broken streetlights, litter and unsafe pedestrian crossings.

## Project aims

CIVICLENS aims to:

- Give residents a clear way to report local issues.
- Help people find existing reports before submitting a new one.
- Give residents a structured space to discuss issues through proposals, questions, evidence and concerns.
- Support fair prioritisation through resident voting.
- Make moderation transparent through published rules, recorded reasons and an appeals process.
- Show which organisation is responsible for an issue, its response and the next action.
- Let residents follow an issue from its initial report through to closure.
- Give administrators an overview of community concerns, response times and unresolved issues.

## Users and roles

The application supports four roles:

- **Resident** — reports issues, searches existing reports, contributes to issue discussions, votes on issues, submits proposals and appeals moderation decisions.
- **Moderator** — reviews flagged content, records moderation decisions and reasons, reviews appeals and confirms or rejects possible duplicate reports.
- **Council officer** — records an organisation's response and next action for an issue, and can review possible duplicate reports.
- **Administrator** — has moderation oversight and access to the administration dashboard.

The frontend uses role-based route guards, and the backend checks permissions independently. Hiding a control in the interface is not treated as sufficient authorisation.

## Implemented functionality

The current repository includes the following application features:

1. **Authentication and roles** — resident registration, sign-in and sign-out, with role-specific access.
2. **Issue reporting** — residents can submit an issue with a category, location details, description, desired outcome and optional photograph.
3. **Issue search and filtering** — browse issues and narrow results using search and filters.
4. **Issue detail and history** — view issue information, discussion, status changes, timeline and linked reports.
5. **Structured discussion** — add proposal, question, evidence and concern contributions to an issue.
6. **Resident prioritisation** — residents can cast and remove votes on issues, subject to the application's voting rules.
7. **Duplicate review** — users can flag possible duplicates; authorised reviewers decide whether the reports should be linked.
8. **Moderation and appeals** — review flagged content, record decisions and reasons, view decision history, and submit or review appeals.
9. **Published rules** — the Rules page explains the platform's moderation rules.
10. **Council responses** — council officers can record a response, responsible organisation and next action; issue visitors can view saved responses.
11. **Proposals and insights** — residents can submit proposals, and users can search submitted proposals.
12. **Administration dashboard** — administrators can view report totals, unresolved and resolved/closed issues, average response time, issue themes and unresolved reports.

## Technology

- **Frontend:** Vite, React and TypeScript.
- **Backend:** Python and FastAPI.
- **Database:** SQLite.
- **Frontend styling and components:** Tailwind CSS and reusable UI components.
- **Testing:** pytest for the backend; Node's test runner and Vitest for frontend tests.

The frontend communicates with the backend through `/api`. The backend validates requests, enforces permissions and applies application rules. Important checks must not rely on the frontend alone.

## Project principles

### People remain responsible for decisions

AI may assist with tasks such as suggesting possible duplicate reports or drafting neutral discussion summaries. It must not independently publish reports, moderate content, confirm duplicate links, prioritise issues or make decisions. Suggestions must be reviewed and approved by a person.

### Keep decisions transparent

Moderation and prioritisation should be understandable. Record relevant decisions, who made them, when they were made and the reasons behind them. Users should be able to understand the status and history of an issue.

### Protect users and their information

The project uses fictional or synthetic data only. Do not add real residents' personal information, real reports or other sensitive information to the project. Access to features and data must be controlled according to user roles.

### Build the essentials first

Keep work focused on the agreed project requirements and client feedback. Optional features should not displace unfinished core functionality or necessary testing and maintenance.

## What success looks like

A resident should be able to find an existing issue or submit a new report, contribute constructively to discussion, vote on priorities, and follow the issue's moderation decisions, council response and progress. Moderators and council officers should have the tools needed for their responsibilities, while administrators should have appropriate oversight.

## Run locally

Follow the [frontend setup and run instructions](frontend/README.md#run-locally). The frontend README also documents dependency installation, tests, linting and production builds.

The examples below use Windows PowerShell and assume the backend virtual environment is `backend/.venv`.

### 1. Install dependencies

From the project root, follow the installation instructions in [frontend/README.md](frontend/README.md). In brief:

```powershell
py -3.15 -m venv backend/.venv
.\backend\.venv\Scripts\python.exe -m pip install --only-binary=:all: -r backend/requirements-dev.txt
```

Then install frontend dependencies from `frontend/`:

```sh
npm ci
```

If you already have a suitable virtual environment, use its Python executable instead of creating another one.

### 2. Seed the demo data

From the project root, enter `backend/` and run:

```powershell
cd backend
.\.venv\Scripts\python.exe -m data_demo.seed_demo
```

Run this before signing in with a demo account. The seed script creates the fictional example reports, proposals and demo users. It is designed to be safe to rerun without duplicating the seeded examples or deleting existing data.

### 3. Start the backend

From the project root:

```powershell
.\backend\.venv\Scripts\python.exe -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port 8000
```

The API documentation is available at `http://127.0.0.1:8000/docs`.

### 4. Start the frontend

In a second terminal, change to `frontend/` and run:

```sh
npm run dev
```

Open the local URL printed by Vite. Keep both servers running while using the application. The Vite development server forwards `/api` requests to the backend at `http://127.0.0.1:8000`.

## Demo accounts

All demo accounts use the password `civiclens-demo`. The sign-in page's **Demo Access** controls can sign in with these accounts.

| Role            | Email                   |
| --------------- | ----------------------- |
| Resident        | `sam@civiclens.local`   |
| Moderator       | `maya@civiclens.local`  |
| Council officer | `jo@civiclens.local`    |
| Administrator   | `priya@civiclens.local` |

## Suggested demo walkthrough

1. **Sign in as a resident.** Use Demo Access or sign in as Sam. Show the issue list, search and filters, then open an issue.
2. **Explore an issue.** Show its details, status timeline, linked issues, discussion contributions and any council responses. Add a discussion contribution if appropriate for the demo.
3. **Report an issue.** Submit a fictional report with a category, location, description and desired outcome. An optional JPG or PNG photograph can also be attached.
4. **Show prioritisation.** Demonstrate voting on an issue and removing a vote.
5. **Show proposals.** Submit a resident proposal, then use Insights to search proposals or show all proposals.
6. **Show moderation.** Sign out and use the Moderator demo account. Open Moderation to review flagged content, record a decision and reason, inspect decision history, and review appeals. Use Possible duplicates to confirm or reject a duplicate flag.
7. **Show the resident appeals flow.** Sign back in as a resident and open Appeals to view removed reports and submit an appeal where a demo decision is available.
8. **Show council responses.** Sign in as the Council officer, open an issue and record the responsible organisation, response and next action. Return to the issue as another role to show that the response is visible.
9. **Show administration.** Sign in as the Administrator and open the administration dashboard to view report totals, themes, response time and unresolved issues.
10. **Show published rules.** Open Rules to explain the moderation rules that guide decisions.

The exact records shown depend on the current contents of the local SQLite database. If a demo action has already been performed, the seeded data may no longer be in its original state.

## Tests and code quality checks

Run the backend tests from the project root:

```powershell
.\backend\.venv\Scripts\python.exe -m pytest -c backend/pytest.ini backend -v
```

Run frontend tests, linting and a production build from `frontend/`:

```sh
npm test
npm run lint
npm run build
```

Run the tests after making changes and before committing. Keep commits focused on one logical change, use descriptive messages, and include the relevant Tuleap task or story ID where applicable.

## Troubleshooting

| Problem                                                     | What to check                                                                                          |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| A Demo Access button reports an incorrect email or password | Run the demo seed command, then try again.                                                             |
| The app cannot reach the server                             | Check that the backend is running on `127.0.0.1:8000`.                                                 |
| API requests fail                                           | Open `http://127.0.0.1:8000/docs` and check that the API is responding.                                |
| The app returns to the sign-in page                         | Sign in again; the session may have expired or the local database may have been reset.                 |
| Frontend dependencies do not install                        | Check the Node.js version and run `npm ci` from `frontend/`.                                           |
| Backend dependencies do not install                         | Check that the selected virtual environment uses the Python version specified in `frontend/README.md`. |
