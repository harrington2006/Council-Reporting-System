"""Minimal Flask entry point for serving the CIVICLENS front-end prototype."""
from flask import Flask, render_template

app = Flask(__name__)


@app.get("/")
def home():
    return render_template("index.html")


if __name__ == "__main__":
    # Debug is disabled by default. Add API routes and server-side validation here.
    app.run(host="127.0.0.1", port=5000, debug=False)
