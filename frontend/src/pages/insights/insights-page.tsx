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

    if (query === "") {
      setError("Enter a keyword to search for.");
      return;
    }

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
    <section className="mx-auto max-w-180 py-6" aria-labelledby="proposals-heading">
      <h1 id="proposals-heading" className="text-2xl font-semibold">Search proposals</h1>
      <p>Search submitted proposals by title, category, location, or details.</p>
      <form
        className="my-5 grid gap-3"
        role="search"
        aria-label="Search proposals"
        onSubmit={(event) => {
          event.preventDefault();
          void loadProposals(keyword.trim());
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="proposal-search-keyword">Keyword</label>
          <input
            className="rounded border border-neutral-400 bg-white p-2"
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
          <button
            className="mt-2 cursor-pointer rounded bg-neutral-800 px-4 py-2.5 text-white disabled:cursor-wait disabled:opacity-65"
            type="submit"
            disabled={loading}
          >
            Search proposals
          </button>
          <button
            className="mt-2 cursor-pointer rounded bg-neutral-800 px-4 py-2.5 text-white disabled:cursor-wait disabled:opacity-65"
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
      {error && <p className="text-red-700" role="alert">{error}</p>}
      {proposals !== null && (
        <>
          <p role="status">
            {proposals.length === 0
              ? "No proposals found."
              : `${proposals.length} ${proposals.length === 1 ? "proposal" : "proposals"} found.`}
          </p>
          <ul className="grid gap-3">
            {proposals.map((proposal) => (
              <li
                key={proposal.proposal_id}
                className="rounded-md border border-slate-300 p-4 wrap-anywhere"
              >
                <h2 className="font-semibold">{proposal.title}</h2>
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
