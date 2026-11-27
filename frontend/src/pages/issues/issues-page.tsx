import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/auth/use-auth";
import { RESIDENT_ONLY } from "@/lib/constants/roles";
import { cn } from "@/lib/utils";

import IssueCard from "./issue-card";
import IssueFilters from "./issue-filters";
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

function ReportButton() {
  return (
    <Button nativeButton={false} render={<Link to="/issues/new" />}>
      <Plus data-icon="inline-start" />
      Report an issue
    </Button>
  );
}

function LoadingState() {
  return (
    <div
      className="flex flex-col gap-3"
      role="status"
      aria-label="Loading issues"
    >
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="h-28 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Card>
      <CardContent
        className="flex flex-col items-center gap-3 py-8 text-center"
        role="alert"
      >
        <p className="text-sm text-muted-foreground">
          Could not load issues. Please try again.
        </p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}

type EmptyStateProps = {
  hasActiveFilters: boolean;
  onClear: () => void;
  canReport: boolean;
};

function EmptyState({ hasActiveFilters, onClear, canReport }: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <h2 className="font-semibold">
          {hasActiveFilters
            ? "No issues match those filters"
            : "No issues have been reported yet"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {hasActiveFilters
            ? "Try a different search, or clear the filters to see every report."
            : "Be the first to report a problem in your area."}
        </p>
        {hasActiveFilters ? (
          <Button variant="outline" onClick={onClear}>
            Clear filters
          </Button>
        ) : (
          canReport && <ReportButton />
        )}
      </CardContent>
    </Card>
  );
}

type PaginationProps = {
  page: number;
  pageCount: number;
  onPageChange: (page: number) => void;
};

function Pagination({ page, pageCount, onPageChange }: PaginationProps) {
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between">
      <p className="text-sm text-muted-foreground">
        Page {page} of {pageCount}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft data-icon="inline-start" />
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pageCount}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRight data-icon="inline-end" />
        </Button>
      </div>
    </nav>
  );
}
