# CIVICLENS

## CE320 Group 8 — Local Issue Reporting and Discussion Platform

CIVICLENS is a platform where residents can report local problems, discuss possible solutions and follow each issue through to resolution. It focuses on making community concerns easier to raise, understand, prioritise and track.

Examples include potholes, broken streetlights, litter and unsafe pedestrian crossings.

## Project aims

CIVICLENS aims to:

- Give residents a clear way to report local issues and provide the information needed to understand them.
- Help people find and review existing reports before submitting a new one.
- Give residents a structured space to discuss issues through proposals, questions, evidence and concerns.
- Make prioritisation fair and understandable.
- Make moderation transparent, with published rules, recorded reasons and an appeals process.
- Make it clear which organisation is responsible for an issue, what its response is and what happens next.
- Let residents follow an issue from its initial report through to closure.
- Provide an overview of community concerns, response times and unresolved issues.

## Users and roles

The platform has four main user roles:

- **Resident** — submits reports, searches existing issues, contributes to discussions and expresses priorities.
- **Moderator** — reviews flagged content, applies the published moderation rules, records decisions and handles appeals.
- **Council officer** — responds to reports on behalf of an organisation, records responsibility and identifies the next action.
- **Administrator** — oversees the platform and its administration.

Each role should have access only to the actions and information appropriate to its responsibilities.

## Core project requirements

The following features define the required scope of CIVICLENS:

1. **User roles and permissions** — support residents, moderators, council officers and administrators.
2. **Issue reporting** — allow residents to submit an issue with its category, map location, description, photographs and desired outcome.
3. **Search and filtering** — let users search and filter existing issues before creating a report.
4. **Duplicate reporting** — allow possible duplicates to be flagged, with a person confirming before reports are linked.
5. **Structured discussion** — support proposals, questions, evidence and concerns on an issue.
6. **Transparent moderation** — provide published moderation rules, recorded decision reasons, appeals and decision history.
7. **Fair prioritisation** — allow residents to express priorities fairly, for example through a limited number of votes per resident.
8. **Council responses and next actions** — record responses, the responsible organisation and what should happen next.
9. **Issue status timeline** — show the progress of each issue from report to closure.
10. **Dashboard** — present themes, response times and unresolved issues.

These are the project's minimum requirements. Optional additions should only be considered once the core requirements are working and their value has been agreed with the client.

## Technology

CIVICLENS is being developed as a web application using:

- **Frontend:** Vite, React and TypeScript — the user interface and client-side experience.
- **Backend:** Python and FastAPI — the API and application logic.
- **Database:** SQLite — persistent application data.

The frontend communicates with the backend through the API. The backend is responsible for validating requests, applying permissions and enforcing application rules; important checks must not rely on the frontend alone.

### Council response progress

The current council response work includes a SQLite `council_responses` table with a response, responsible organisation, next action, related issue, council officer and creation time. The issue detail page shows the response form only to signed-in council officers, and the backend validates and saves submissions against the selected issue. Issue details display saved responses to visitors and show an empty state when no response has been recorded.

## Project principles

### People remain responsible for decisions

AI may assist with tasks such as suggesting possible duplicate reports or drafting neutral discussion summaries. It must not independently publish reports, moderate content, confirm duplicate links, prioritise issues or make decisions. Suggestions must be reviewed and approved by a person.

### Keep decisions transparent

Moderation and prioritisation should be understandable. Record relevant decisions, who made them, when they were made and the reasons behind them. Users should be able to understand the status and history of an issue.

### Protect users and their information

The project uses fictional or synthetic data only. Do not add real residents' personal information, real reports or other sensitive information to the project. Access to features and data must be controlled according to user roles.

### Build the essentials first

Prioritise the ten mandatory requirements before optional features. Keep features focused on the project's purpose: helping communities raise concerns, discuss them constructively and see what happens next.

### Agree before assuming

If a requirement or expected behaviour is unclear, raise the question with the team or client and agree an approach before building around an assumption.

## What success looks like

CIVICLENS should make it possible for a resident to:

- Find out whether an issue has already been reported.
- Submit a clear report with enough detail for others to understand it.
- Contribute constructively to discussion and community prioritisation.
- See how moderation decisions are reached and appeal where appropriate.
- Follow responses, responsibility and progress until the issue is closed.

The finished system should also give moderators and council officers the information and tools they need to manage reports responsibly, while giving administrators appropriate oversight.

## Demo walkthrough

Follow the [local setup instructions](frontend/README.md#run-locally). Then, from the project root, load the fictional demo data:

```powershell
cd backend
.\.venv\Scripts\python.exe -m data_demo.seed_demo
```

Use your chosen project Python executable if the virtual environment lives elsewhere. **Run this before signing in:** it also creates the demo logins that the **Demo Access** buttons use. Rerunning it does not duplicate the examples or delete existing data.

### Demo logins

All demo accounts use the password `civiclens-demo`. The **Demo Access** buttons on the sign-in page log in as these accounts for you.

| Role            | Email                   |
| --------------- | ----------------------- |
| Resident        | `sam@civiclens.local`   |
| Moderator       | `maya@civiclens.local`  |
| Council officer | `jo@civiclens.local`    |
| Administrator   | `priya@civiclens.local` |

### Walkthrough

1. **Sign in:** choose **Resident** under **Demo Access**, or type `sam@civiclens.local` and `civiclens-demo`. A wrong password shows an error. Reloading the page keeps you signed in. To show registration, choose **Create an account** and enter a first name, surname, a fictional email such as `taylor@example.com` and a password of at least eight characters. This creates a real resident account; registering the same email again shows that it is already in use.
2. **Find issues:** choose **Show all issues** to see the seeded pothole, streetlight, litter and bench reports. Search `demo pothole` to narrow the list. Open its discussion to see all four post types. Add a **Question** such as “Could the repair be done outside the morning rush?” and reload to show it was saved.
3. **Report an issue:** as a resident, submit **Street Lighting** on `Alder Lane`, postcode `DEMO 5EE`. Use “Demo crossing light stays dark after dusk” for the description and “Repair the light by the crossing” for the desired outcome. Leave the optional photo blank, or select a fictional JPG or PNG up to 5 MB. Note the reference number and search `demo crossing light` under **Issues** to find the report.
4. **Find and submit proposals:** under **Insights**, select **Show all proposals** or search `pollinator`. Then use the resident **Proposals** form to submit the example below and search `water refill` under **Insights** to find it. This is separate from a _Proposal_ post in an issue discussion.
5. **Show roles and permissions:** open **Rules** for the published rules. Log out from the account menu and choose **Moderator**, **Council officer** or **Administrator** to show how the menu changes. Only residents can report issues, post in discussions and submit proposals; the server refuses these for other roles. As a council officer, open an issue to submit its response, responsible organisation and next action. Other visitors to the issue can view saved responses. The moderation and admin screens are not built yet.
6. **Show appeals (API only for now):** the **Appeals** page is not built yet, so use the API documentation at `http://127.0.0.1:8000/docs`. Open `POST /api/auth/login`, choose **Try it out** and log in with a demo account. Copy the `token` from the response, select **Authorize** at the top of the page and paste it. Then run `GET /api/moderation/appeals`: Sam sees his 2 appeals, Maya (moderator) and Priya (administrator) see all 3, and Jo (council officer) is refused.

| Proposal field  | Example                                                             |
| --------------- | ------------------------------------------------------------------- |
| Title           | Demo: Water refill station at Willow Park                           |
| Category        | Parks & Green Spaces                                                |
| Location        | Willow Park entrance                                                |
| Summary         | Add a public drinking-water refill point.                           |
| Description     | Install a bottle-filling tap next to the park entrance.             |
| Expected impact | Park visitors can refill bottles instead of buying single-use ones. |

### If something does not work

| Problem | Fix |
| --- | --- |
| A **Demo Access** button says “Wrong email or password.” | Run the seed command above, then try again. |
| “Could not reach the server. Try again.” | Start the API ([run locally](frontend/README.md#run-locally)) and keep it running. |
| The app shows the sign-in page after you were signed in | Your session ended (for example, the database was reset). Sign in again. |
