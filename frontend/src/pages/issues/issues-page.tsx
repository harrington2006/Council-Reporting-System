import { useAuth } from "@/auth/use-auth";
import { RESIDENT_ONLY } from "@/lib/constants/roles";
import { cn } from "@/lib/utils";
import EmptyState from "./components/empty-state";
import ErrorState from "./components/error-state";
import IssueCard from "./components/issue-card";
import IssueFilters from "./components/issue-filters";
import LoadingState from "./components/loading-state";
import Pagination from "./components/pagination";
import ReportButton from "./components/report-button";
import { applyIssueFilters } from "./helpers/apply-issue-filters";
import { useIssueFilters } from "./helpers/use-issue-filters";
import { useIssues } from "./helpers/use-issues";

export default function IssuesPage() {
  const { user } = useAuth();
  const { filters, setFilters, clearFilters, hasActiveFilters } =
    useIssueFilters();
  const issues = useIssues(filters.keyword);

  // Only the keyword hits the server; the other filters run on the cached list.
  const result = applyIssueFilters(issues.data ?? [], filters);
  const canReport = !!user && RESIDENT_ONLY.includes(user.role);

  function renderResults() {
    if (issues.isPending) return <LoadingState />;
    if (issues.isError)
      return <ErrorState onRetry={() => void issues.refetch()} />;

    if (result.total === 0) {
      return (
        <EmptyState
          hasActiveFilters={hasActiveFilters}
          onClear={clearFilters}
          canReport={canReport}
        />
      );
    }

    return (
      <>
        {/* Dimmed while a new search loads over the previous results */}
        <div
          className={cn(
            "flex flex-col gap-3 transition-opacity",
            issues.isPlaceholderData && "opacity-60",
          )}
        >
          {result.items.map((issue) => (
            <IssueCard key={issue.issue_id} issue={issue} />
          ))}
        </div>

        {result.pageCount > 1 && (
          <Pagination
            page={result.page}
            pageCount={result.pageCount}
            onPageChange={(page) => setFilters({ page })}
          />
        )}
      </>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            Millbrook · Community
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">
            Local issues
          </h1>
          <p className="mt-1 text-muted-foreground">
            See what neighbours have reported and follow each issue through to a
            resolution.
          </p>
        </div>
        {canReport && <ReportButton />}
      </header>

      <IssueFilters filters={filters} onChange={setFilters} />

      {issues.data && (
        <p aria-live="polite" className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{result.total}</span>{" "}
          {result.total === 1 ? "issue" : "issues"} in Millbrook
        </p>
      )}

      {renderResults()}
    </div>
  );
}
