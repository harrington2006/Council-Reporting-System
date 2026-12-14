"""Add fictional demo examples to the local CivicLens database without resetting it."""

from contextlib import closing

from app import db

# One login per role for the sign-in page's demo buttons. Fictional, local only.
DEMO_PASSWORD = "civiclens-demo"
DEMO_ACCOUNTS = (
    ("Sam", "Resident", "sam@civiclens.local", "resident"),
    ("Maya", "Moderator", "maya@civiclens.local", "moderator"),
    ("Jo", "Officer", "jo@civiclens.local", "council_officer"),
    ("Priya", "Admin", "priya@civiclens.local", "administrator"),
)

ISSUES = (
    (
        "pothole",
        "Demo pothole beside the bus stop on Finch Lane.",
        "Finch Lane",
        "DEMO 1AA",
        "Resurface the broken patch by the kerb.",
    ),
    (
        "lighting",
        "Demo streetlight flickers at the entrance to Willow Park.",
        "Willow Walk",
        "DEMO 2BB",
        "Repair the lamp so the entrance is visible after dark.",
    ),
    (
        "litter",
        "Demo litter collects around the overflowing bin at Reed Square.",
        "Reed Square",
        "DEMO 3CC",
        "Empty the bin and clear the litter around it.",
    ),
    (
        "other",
        "Demo bench has a loose seat slat beside the canal footpath.",
        "Canal Walk",
        "DEMO 4DD",
        "Secure or replace the loose slat.",
    ),
)

POTHOLE_POSTS = (
    (
        "proposal",
        "Paint a temporary warning around the pothole until it can be filled.",
    ),
    ("question", "Can the bus stop stay open while the repair is carried out?"),
    (
        "evidence",
        "After rain, a puddle hides the broken edge from people stepping off the bus.",
    ),
    (
        "concern",
        "Moving the stop could make it harder for residents with limited mobility.",
    ),
)

# (who appeals, issue category, reason). "sam" is the resident demo login;
# "demo" is the shared demo resident, so moderators see more appeals than Sam does.
APPEALS = (
    (
        "sam",
        "pothole",
        "Demo: my photo of the pothole was hidden, but it shows no one.",
    ),
    (
        "sam",
        "litter",
        "Demo: my report was marked as a duplicate of a different bin.",
    ),
    (
        "demo",
        "lighting",
        "Demo: my question about the streetlight was removed unfairly.",
    ),
)

PROPOSALS = (
    (
        "Demo: Covered cycle parking at Finch Lane",
        "transport-roads",
        "Finch Lane",
        "Add sheltered cycle parking at the bus stop.",
        "Install six covered stands beside the bus stop without narrowing the footway.",
        "People travelling by bike and bus would have a dry place to lock their cycles.",
    ),
    (
        "Demo: Pollinator garden at Willow Park",
        "parks-green-spaces",
        "Willow Park",
        "Turn a small grass verge into a wildflower bed.",
        "Plant native wildflowers beside the park entrance and leave the path clear.",
        "Park visitors get more flowers to enjoy and pollinators gain a food source.",
    ),
    (
        "Demo: Recycling bins at Reed Square",
        "environment-recycling",
        "Reed Square",
        "Put a labelled recycling bin next to the general waste bin.",
        "Start with one paired bin station and check how often each bin fills up.",
        "Visitors can sort waste without walking to another part of the square.",
    ),
)


def seed_demo(conn):
    for first_name, surname, email, role in DEMO_ACCOUNTS:
        exists = conn.execute(
            "SELECT 1 FROM users WHERE email = ?", (email,)
        ).fetchone()
        if not exists:
            db.register(conn, first_name, surname, email, DEMO_PASSWORD, role)

    resident = db.demo_user(conn)
    issue_ids = {}

    for category, description, street, postcode, outcome in ISSUES:
        existing = conn.execute(
            "SELECT issue_id FROM issues WHERE user_id = ? AND description = ?",
            (resident, description),
        ).fetchone()
        if existing:
            issue_id = existing["issue_id"]
        else:
            issue_id = db.report_issue(
                conn, resident, category, description, street, postcode, outcome
            )
        issue_ids[category] = issue_id

        if category == "pothole":
            for post_type, text in POTHOLE_POSTS:
                exists = conn.execute(
                    "SELECT 1 FROM posts WHERE issue_id = ? AND user_id = ? "
                    "AND post_type = ? AND text = ?",
                    (issue_id, resident, post_type, text),
                ).fetchone()
                if not exists:
                    db.add_post(conn, issue_id, resident, post_type, text)

    for proposal in PROPOSALS:
        exists = conn.execute(
            "SELECT 1 FROM proposals WHERE user_id = ? AND title = ?",
            (resident, proposal[0]),
        ).fetchone()
        if not exists:
            db.create_proposal(conn, resident, *proposal)

    sam = conn.execute(
        "SELECT user_id FROM users WHERE email = ?", ("sam@civiclens.local",)
    ).fetchone()["user_id"]
    for who, category, reason in APPEALS:
        user_id = sam if who == "sam" else resident
        exists = conn.execute(
            "SELECT 1 FROM appeals WHERE user_id = ? AND reason = ?",
            (user_id, reason),
        ).fetchone()
        if not exists:
            db.create_appeal(conn, user_id, issue_ids[category], reason)


if __name__ == "__main__":
    with closing(db.connect()) as conn:
        seed_demo(conn)
    print("Fictional demo accounts, issues, discussion posts, proposals and appeals are ready.")
