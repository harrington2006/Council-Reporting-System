import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { RESIDENT_ONLY } from "@/lib/constants/roles";
import { useAuth } from "@/auth/use-auth";

import IssueCard from "./issue-card";
import IssueFilters from "./issue-filters";
import { useIssueFilters } from "./helpers/use-issue-filters";
import { useIssues } from "./helpers/use-issues";
import { applyIssueFilters } from "./helpers/apply-issue-filters";

export default function IssuesPage() {
  const { user } = useAuth();
  const { filters, setFilters, clearFilters, hasActiveFilters } =
    useIssueFilters();
  const issues = useIssues(filters.keyword);
  const result = applyIssueFilters(issues.data ?? [], filters);

  const canReport = !!user && RESIDENT_ONLY.includes(user.role);
  const reportButton = canReport && (
    <Button nativeButton={false} render={<Link to="/issues/new" />}>
      <Plus data-icon="inline-start" />
      Report an issue
    </Button>
  );

  let content;
  if (issues.isPending) {
    content = (
      <div
        className="flex flex-col gap-3"
        role="status"
        aria-label="Loading issues"
      >
        {Array.from({ length: 3 }, (_, index) => (
          <div
            key={index}
            className="h-28 w-full animate-pulse rounded-xl bg-muted"
          />
        ))}
      </div>
    );
  } else if (issues.isError) {
    content = (
      <Card>
        <CardContent
          className="flex flex-col items-center gap-3 py-8 text-center"
          role="alert"
        >
          <p className="text-sm text-muted-foreground">
            Could not load issues. Please try again.
          </p>
          <Button variant="outline" onClick={() => void issues.refetch()}>
            Try again
          </Button>
        </CardContent>
      </Card>
    );
  } else if (result.total === 0) {
    content = (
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
            <Button variant="outline" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            reportButton
          )}
        </CardContent>
      </Card>
    );
  } else {
    content = (
      <div className="flex flex-col gap-3">
        {result.items.map((issue) => (
          <IssueCard key={issue.issue_id} issue={issue} />
        ))}
      </div>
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
        {reportButton}
      </header>

      <IssueFilters filters={filters} onChange={setFilters} />

      {issues.data && (
        <p aria-live="polite" className="text-sm text-muted-foreground">
          <span className="font-medium text-foreground">{result.total}</span>{" "}
          {result.total === 1 ? "issue" : "issues"} in Millbrook
        </p>
      )}

      {content}

      {result.pageCount > 1 && (
        <nav
          aria-label="Pagination"
          className="flex items-center justify-between"
        >
          <p className="text-sm text-muted-foreground">
            Page {result.page} of {result.pageCount}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={result.page <= 1}
              onClick={() => setFilters({ page: result.page - 1 })}
            >
              <ChevronLeft data-icon="inline-start" />
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={result.page >= result.pageCount}
              onClick={() => setFilters({ page: result.page + 1 })}
            >
              Next
              <ChevronRight data-icon="inline-end" />
            </Button>
          </div>
        </nav>
      )}
    </div>
  );
}
