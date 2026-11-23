import { useState } from "react";
import { searchProposals, type Proposal } from "../../searchProposals";

export default function InsightsPage() {
  const [keyword, setKeyword] = useState("");
  const [proposals, setProposals] = useState<Proposal[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function loadProposals(query?: string) {
    setProposals(null);
    setError("");
    setLoading(true);

    try {
      setProposals(await searchProposals(query));
    } catch {
      setError("Could not search proposals. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="search-page" aria-labelledby="proposals-heading">
      <h1 id="proposals-heading">Search proposals</h1>
      <p>Search submitted proposals by title, category, location, or details.</p>
      <form
        role="search"
        aria-label="Search proposals"
        onSubmit={(event) => {
          event.preventDefault();
          void loadProposals(keyword.trim());
        }}
      >
        <div className="form-field">
          <label htmlFor="proposal-search-keyword">Keyword</label>
          <input
            id="proposal-search-keyword"
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="e.g. bike lanes"
            required
            disabled={loading}
          />
        </div>
        <div className="flex flex-wrap gap-x-3">
          <button className="submit-btn" type="submit" disabled={loading}>
            Search proposals
          </button>
          <button
            className="submit-btn"
            type="button"
            disabled={loading}
            onClick={() => {
              setKeyword("");
              void loadProposals();
            }}
          >
            Show all proposals
          </button>
        </div>
      </form>

      {loading && <p role="status">Loading proposals…</p>}
      {error && <p role="alert">{error}</p>}
      {proposals !== null && (
        <>
          <p role="status">
            {proposals.length === 0
              ? "No proposals found."
              : `${proposals.length} ${proposals.length === 1 ? "proposal" : "proposals"} found.`}
          </p>
          <ul className="search-results">
            {proposals.map((proposal) => (
              <li key={proposal.proposal_id}>
                <h2>{proposal.title}</h2>
                <p>Category: {proposal.category.replaceAll("-", " ")}</p>
                <p>Location: {proposal.location}</p>
                <p>{proposal.summary}</p>
                <p>{proposal.description}</p>
                <p>Expected impact: {proposal.affected_who}</p>
                <p>
                  Submitted: {new Date(proposal.created_at).toLocaleString()}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
