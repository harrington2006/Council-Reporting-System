# CIVICLENS — Front-end prototype

A responsive front-end prototype for the CE320 Group 8 **CIVICLENS: Local Issue Reporting and Discussion Platform** project. It is built with plain HTML, CSS and JavaScript and can be served by the included minimal Flask entry point.

## Run with Flask (recommended for the Python project)

1. Open a terminal in the `civiclens_frontend` folder.
2. Install Flask:

   ```bash
   python -m pip install -r requirements.txt
   ```

3. Start the app:

   ```bash
   python app.py
   ```

4. Open `http://127.0.0.1:5000` in your browser.

The `app.py` file currently serves the front-end only. API routes, authentication, database connection and server-side permission checks still need to be implemented by the team.

### Run without Flask

You can also run a static server:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000/templates/`.

## Demo accounts / roles

Select **Sign in**, enter any email address and a password of at least four characters, then choose a demo role:

- **Resident** — submit reports, join discussions and use up to three priority votes.
- **Moderator** — record moderation decisions, reasons and duplicate-link confirmations.
- **Council officer** — record organisation responses, next actions and status updates.
- **Administrator** — access both moderator and council-officer demonstration controls.

Role switching is only for demonstrating the four interfaces. A real system must enforce roles and permissions on the server. Public sign-up creates a resident account only. The demo does not save passwords.

## Features implemented in the front-end prototype

| Source requirement / Tuleap task | Front-end implementation |
|---|---|
| Starting the base app | Responsive page shell, navigation and demo state |
| Create signup page skeleton and visuals | Resident registration form |
| Create login page skeleton and visuals | Sign-in page and demo role selector |
| Report search function | Keyword, category and status filters |
| Create report form skeleton and visuals | Category, location, description, photo and desired outcome fields |
| Search and filter before reporting | Browse-issues page and similar-report check on the report form |
| Flag possible duplicates | Text-similarity suggestions; a moderator must confirm before a link is made |
| Proposal page skeleton, functionality and visuals | Dedicated structured contribution page for proposal, question, evidence or concern |
| Fair priorities | Each demo resident can support a maximum of three issues |
| Moderation | Published-rule reminder, recorded decision/reason, appeal submission and decision history |
| Council response | Responsible organisation, response and next action |
| Status timeline | Report, status change, response, moderation and appeal events are recorded |
| Dashboard | Themes, unresolved issues, resolved issues and average response time |

## Project structure

```text
civiclens_frontend/
├── app.py
├── requirements.txt
├── database_schema.sql
├── templates/
│   └── index.html
└── static/
    ├── css/
    │   └── styles.css
    └── js/
        └── app.js
```

## Database task starter

`database_schema.sql` provides an initial SQLite design for users, issues, structured discussion, votes, duplicate review, moderation decisions, appeals, council responses and status history. It is not connected to the front-end prototype yet. Review the table names and constraints with the group before using it as the final schema.

## Important limitations before final submission

- Browser `localStorage` is used for demo data. Connect forms and issue actions to Flask API routes and the SQL database.
- Implement secure server-side authentication, password hashing, session management and role-based access control.
- Enforce the three-vote limit on the server, not only in JavaScript.
- Validate and store uploaded images securely on the server.
- The location field stores an address or place description and offers an OpenStreetMap search link. Add an interactive map/location picker if the client requires one.
- The similar-report feature is a basic keyword comparison for demonstration, not an AI model. A person must confirm any duplicate link.
- The prototype does not use AI to publish, moderate or decide anything.
- Add automated tests for permissions, the vote limit, duplicate confirmation, moderation, appeals, status changes and data validation.

## Reset the demo data

Open the browser developer console and run:

```js
localStorage.removeItem('civiclens_demo_v1');
location.reload();
```

This restores the original sample reports.

# CIVICLENS

**CE320 Group 8: Local Issue Reporting and Discussion Platform**  
**Language:** Python  
**Project data:** Fictional / synthetic data only

CIVICLENS gives residents a place to report local problems, discuss possible solutions and follow each issue through to closure. Examples include potholes, broken streetlights, litter and unsafe crossings.

This README is the team's shared checkpoint for the project: what we are building, what must be delivered, and how we work safely together. Keep it up to date when the agreed setup or workflow changes.

## 1. Project principles

- **Make decisions visible.** Moderation and prioritisation decisions must show their rules, reasons and history.
- **People remain responsible.** AI may suggest possible duplicates or draft summaries, but it must never publish reports, moderate content, link reports as confirmed duplicates, or make decisions by itself. A person reviews and confirms suggestions.
- **Build the required features first.** Optional ideas come after the mandatory requirements work and should be agreed with the client.
- **Do not guess requirements.** Record unclear points as questions for the client/team and agree the answer before implementing behaviour that depends on it.
- **Keep data fictional.** Do not put real residents' personal information, real reports or sensitive information into the project.

## 2. Users and roles

CIVICLENS has four roles, with appropriate permissions:

- **Resident**: reports issues, searches existing reports, joins discussions and expresses priorities.
- **Moderator**: applies the published moderation rules, records reasons and handles appeals.
- **Council officer**: records organisational responses, responsibility and next actions.
- **Administrator**: manages the platform and its administration.

The exact permissions and any role-specific restrictions should be captured in the relevant user stories and acceptance examples before implementation.

## 3. Mandatory requirements

These ten features define the minimum project scope. Track each as a user story in the Group 8 Tuleap project and link implementation tasks and commits to it.

1. **Role-based access:** resident, moderator, council-officer and administrator roles.
2. **Issue reporting:** submit a category, map location, description, photographs and desired outcome.
3. **Search before reporting:** search and filter existing issues before creating a new report.
4. **Possible duplicates:** flag potential duplicates; a person must confirm before reports are linked.
5. **Structured discussion:** support proposals, questions, evidence and concerns.
6. **Transparent moderation:** publish moderation rules and record reasons, appeals and decision history.
7. **Fair prioritisation:** let residents express priorities fairly (for example, with a limited number of votes per resident).
8. **Responses and next steps:** record responses, the responsible organisation and the next action.
9. **Issue lifecycle:** provide a status timeline from initial report through to closure.
10. **Dashboard:** show themes, response times and unresolved issues.

### Optional ideas

Only consider these once the mandatory features are working, and agree scope with the client first:

- Text-similarity suggestions for possible duplicate reports.
- AI-drafted, neutral discussion summaries for human approval.
- User-controlled notification preferences.
- Timed consultations with opening and closing dates.
- Other useful additions agreed with the client.

## 4. Planning and tracking work

Use the Group 8 **Tuleap project (G320008)** as the shared place for project evidence: user stories, tasks, questions, decisions, documents and the Kanban board.

- Write stories from the user's point of view and describe the value they provide. A technical task (such as “create the database table”) is not, by itself, a user story.
- Add clear acceptance examples so the team can tell when a story is complete. Ask the client about ambiguity rather than silently inventing requirements.
- The client sets story priorities; the team estimates the effort. Keep estimates consistent and revisit the plan when actual progress differs from expectations.
- Break stories into small, owned tasks. Include testing, integration and documentation—not just feature coding.
- Finish and integrate a story before starting lots of unrelated work. Keep blockers, decisions and changes to the plan visible in Tuleap.

## 5. Development and testing

CIVICLENS is a Python project. Agree and record the Python version, dependencies, project entry point and exact setup/run commands with the team. The commands below are a starting point; adjust them if the repository structure or chosen tooling requires it.

### Local setup

```bash
# Create a virtual environment
python -m venv .venv

# Activate it (choose the command for your operating system)
# macOS / Linux:
source .venv/bin/activate

# Windows PowerShell:
.venv\Scripts\Activate.ps1

# If the repository contains requirements.txt, install its dependencies
pip install -r requirements.txt
```

<!-- ### Run and test

- **Run the application:** add the agreed command here once the application entry point is established (for example, `python <entry-point>.py`).
- **Run the tests:** the CE320 Python lab uses `unittest`. From the repository root, try:

```bash
python -m unittest discover -v
``` -->

### Our quality habits

- Write automated tests for behaviour, including normal cases, edge cases and invalid input. Tests should check expected results rather than relying on someone reading printed output.
- Prefer the **red → green → refactor** cycle: write a focused failing test, make the smallest change that passes it, then improve the design while keeping all tests green.
- Refactoring should improve structure without intentionally changing behaviour. Run the relevant tests before and after it.
- Make small, understandable changes. Run the relevant tests after each meaningful change and the full suite before committing when practical.
- Review code together. Names should communicate intent; avoid unnecessary complexity and duplication.
- Do not mark a feature complete just because its code exists: check its acceptance examples, tests and integration.

## 6. Git and repository safety: read before you commit

> **Important CE320 project rule:** from the group-project launch onwards, project work is committed directly to **`master`**. The Lab 04 guidance says task branches beyond initial testing can incur penalties. Do not create feature branches for normal project tasks unless the team has confirmed a specific exception with the teaching team.

Git is shared team history, not just a backup. A careless command can overwrite work or remove changes belonging to you or someone else. **If you are unsure about a command, a merge/conflict, or the effect of a code change, stop and ask another team member before proceeding.** It is much safer to ask than to guess.

### Safe everyday workflow

Start from the repository root and check where you are before changing anything:

```bash
git status
git branch --show-current
git pull
```

For the CE320 group project, confirm that you are on the shared project branch (`master`) before working. Then:

1. Pick up an agreed, prioritised Tuleap task.
2. Make one small, coherent change.
3. Inspect what changed with `git status` and `git diff`.
4. Run the relevant tests; fix failures before committing.
5. Stage only the files you intend to include: `git add <file-or-path>`.
6. Inspect the staged snapshot: `git diff --staged` and `git status`.
7. Commit with the real Tuleap task ID and the required team attribution (see below).
8. Synchronise carefully if needed, then push: `git push`.
9. Check that the push succeeded and that the commit appears in the remote repository. Update the related Tuleap task/story.

### Commit messages

Every project commit should identify the **Driver**, **Navigator** and the related **Tuleap task**. Use the team's actual Essex user IDs and task ID, for example:

```text
[Driver: ab12345]
[Navigator: cd67890]
Task #42: Add issue report validation
```

Use the real task number and a short, meaningful description. The Driver is the person operating the keyboard for that change; the Navigator reviews the task, tests and assumptions. Make sure the attribution matches who actually performed each role.

### Git danger signs: do not guess

- **Never use `git push --force` / `git push -f`** on the shared project repository. If a push is rejected, read the message, stop and ask for help rather than trying to overwrite remote history.
- **Do not run destructive commands casually.** `git reset --hard`, `git clean -f`, `git restore <file>` and similar commands can permanently discard work or remove files. Do not use them unless you fully understand the consequences and have checked with a teammate.
- **Do not resolve conflicts by blindly choosing “ours” or “theirs”.** Read the conflicting changes, discuss ownership and intended behaviour, and ask for help if anything is unclear. Re-run tests after resolving conflicts.
- **Do not commit secrets.** Never commit access tokens, passwords, private keys, `.env` files or real personal data. Keep credentials out of source files and report an accidentally exposed secret immediately so it can be revoked.
- **Do not stage everything without checking.** Avoid blindly using `git add .` when you do not know what has changed. Inspect `git status` first and stage the intended files.
- **Do not work on the wrong branch or repository.** Check `git branch --show-current` and `git status` before editing, committing or pushing.
- **A commit is not a push.** A local commit is not visible to teammates until it has been pushed successfully.

If something unexpected happens: stop typing commands, do not try random fixes, preserve the current state, and ask a teammate to look with you. Share the exact command and Git output so the team can diagnose it safely.

## 7. Team collaboration

- Use **pair programming** where practical. The Driver writes the immediate change; the Navigator checks the task, tests, assumptions and wider design. The Navigator is an active reviewer, not a spectator.
- Swap Driver/Navigator at a green test-and-commit checkpoint (and at least every 15 minutes when pairing), so both people understand the code.
- Keep communication respectful and direct. Raise uncertainty, blockers and mistakes early; do not hide them or make risky changes in silence.
- Ask for a second pair of eyes on unfamiliar code, risky changes and Git operations. No one is expected to know every part of the system.
- Share knowledge: avoid leaving one person as the only person who understands a critical feature.
- Record team decisions, meeting notes, absences and blockers in the agreed channel/Tuleap so everyone can catch up.

Agree and record the team's practical arrangements in the Tuleap working agreement:

- Main communication channel: **WhatsApp**
- Meeting/check-in times and core hours: **TBD**
- Pairing and review arrangements: **TBD**
- How to flag urgent blockers or absences: **TBD**

## 8. Definition of done

A story is ready to be marked complete when:

- Its agreed acceptance examples are satisfied.
- Relevant automated tests pass, including appropriate edge cases.
- The change has been reviewed and integrated on the shared project branch.
- The application still runs and related features have not been broken.
- Any necessary documentation has been updated.
- The commit includes Driver/Navigator attribution and the correct Tuleap task reference.
- The commit has been pushed successfully and the Tuleap work item updated.

---

**When in doubt: pause, check, and ask a teammate. Protecting the shared codebase is everyone's responsibility.**
