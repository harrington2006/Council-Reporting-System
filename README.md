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
