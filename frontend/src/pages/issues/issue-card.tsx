import { CalendarDays, ChevronRight } from "lucide-react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import type { IssueSummary } from "../../api/issues";
import StatusBadge from "../../components/status-badge";
import { formatDate } from "../../lib/format";
import { CATEGORY_LABELS } from "../../lib/issue-labels";

export default function IssueCard({ issue }: { issue: IssueSummary }) {
  const href = `/issues/${issue.issue_id}`;

  return (
    <Card>
      <CardContent className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline">
              {CATEGORY_LABELS[issue.category] ?? issue.category}
            </Badge>
            <StatusBadge status={issue.status} />
          </div>
          <h2 className="text-base font-semibold leading-snug">
            <Link to={href} className="hover:underline">
              {issue.street_name}, {issue.postcode}
            </Link>
          </h2>
          <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
            {issue.description}
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" />
            {formatDate(issue.created_at)}
          </p>
        </div>
        <Button
          nativeButton={false}
          render={<Link to={href} />}
          variant="ghost"
          size="sm"
          className="hidden shrink-0 sm:inline-flex"
        >
          View issue
          <ChevronRight data-icon="inline-end" />
        </Button>
      </CardContent>
    </Card>
  );
}
