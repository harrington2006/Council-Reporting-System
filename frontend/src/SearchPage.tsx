import { useState } from 'react';
import { Link } from 'react-router';
import { searchReports, type Report } from './searchReports.ts';

export default function SearchPage() {
  const [keyword, setKeyword] = useState('');
  const [reports, setReports] = useState<Report[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadReports(query?: string) {
    setReports(null);
    setError('');

    if (query === '') {
      setError('Enter a keyword to search for.');
      return;
    }

    setLoading(true);
    try {
      setReports(await searchReports(query));
    } catch {
      setError('Could not search reports. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="mx-auto max-w-180 py-6" aria-labelledby="search-heading">
      <h1 id="search-heading" className="text-2xl font-semibold">Search reports</h1>
      <p>Search descriptions to find reports about a local issue.</p>
      <form
        className="my-5 grid gap-3"
        role="search"
        aria-label="Search reports"
        onSubmit={(event) => {
          event.preventDefault();
          void loadReports(keyword.trim());
        }}
      >
        <div className="flex flex-col gap-1">
          <label htmlFor="search-keyword">Keyword</label>
          <input
            className="rounded border border-neutral-400 bg-white p-2"
            id="search-keyword"
            type="search"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            placeholder="e.g. pothole"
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
            Search reports
          </button>
          <button
            className="mt-2 cursor-pointer rounded bg-neutral-800 px-4 py-2.5 text-white disabled:cursor-wait disabled:opacity-65"
            type="button"
            disabled={loading}
            onClick={() => {
              setKeyword('');
              void loadReports();
            }}
          >
            Show all issues
          </button>
        </div>
      </form>

      {loading && <p role="status">Loading reports…</p>}
      {error && <p className="text-red-700" role="alert">{error}</p>}
      {reports !== null && (
        <>
          <p role="status">
            {reports.length === 0
              ? 'No reports found.'
              : `${reports.length} ${reports.length === 1 ? 'report' : 'reports'} found.`}
          </p>
          <ul className="grid gap-3">
            {reports.map((report) => (
              <li
                key={report.issue_id}
                className="rounded-md border border-slate-300 p-4 wrap-anywhere"
              >
                <h2 className="font-semibold">{report.category}</h2>
                <p>{report.description}</p>
                <p>{report.street_name}, {report.postcode}</p>
                <p>Status: {report.status.replaceAll('_', ' ')}</p>
                <Link className="underline" to={`/issues/${report.issue_id}`}>
                  Open discussion for issue #{report.issue_id}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
