import { useState } from "react";
import { ChevronRight, CircleHelp, Copy, ThumbsUp } from "lucide-react";
import { Link } from "react-router";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS } from "@/lib/constants/issues";
import { cn } from "cn";
import type { IssueDetail } from "../mock-issue";
import { formatLongDate } from "../format";

// Voting and flagging only change local state for now; no requests are sent.
export default function IssueHeader({ issue }: { issue: IssueDetail }) {
  const [hasVoted, setHasVoted] = useState(issue.hasVoted);
  const [flagged, setFlagged] = useState(false);
  const [showVoteHelp, setShowVoteHelp] = useState(false);

  const votes = issue.votes + (hasVoted && !issue.hasVoted ? 1 : 0);
  const votesLeft = issue.votesLeft - (hasVoted && !issue.hasVoted ? 1 : 0);
  const canVote = hasVoted || votesLeft > 0;

  return (
    <header className="flex flex-col gap-4">
      <nav aria-label="Breadcrumb">
        <ol className="flex items-center gap-1 text-sm text-muted-foreground">
          <li>
            <Link to="/issues" className="hover:text-foreground hover:underline">
              Issues
            </Link>
          </li>
          <li aria-hidden>
            <ChevronRight className="size-3.5" />
          </li>
          <li aria-current="page" className="text-foreground">
            Issue details
          </li>
        </ol>
      </nav>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">
            {issue.area}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight">
            {issue.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            {CATEGORY_LABELS[issue.category] ?? issue.category} · Reported by{" "}
            {issue.reportedBy} on {formatLongDate(issue.createdAt)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <StatusBadge status={issue.status} />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setFlagged(true)}
            disabled={flagged}
          >
            <Copy />
            {flagged ? "Flagged for review" : "Flag possible duplicate"}
          </Button>
        </div>
      </div>

      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm">
            <ThumbsUp
              className={cn("size-4", hasVoted && "fill-primary text-primary")}
              aria-hidden
            />
            {votes} {votes === 1 ? "vote" : "votes"}
          </span>
          <Button
            variant={hasVoted ? "secondary" : "outline"}
            size="sm"
            aria-pressed={hasVoted}
            disabled={!canVote}
            onClick={() => setHasVoted((voted) => !voted)}
          >
            {hasVoted ? "Remove vote" : "Vote for issue"}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="How voting works"
            aria-expanded={showVoteHelp}
            onClick={() => setShowVoteHelp((open) => !open)}
          >
            <CircleHelp />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          {votesLeft} of {issue.voteAllowance} votes left
        </p>
        {showVoteHelp && (
          <p className="max-w-xs rounded-md border bg-card p-3 text-right text-xs text-muted-foreground">
            Each resident has {issue.voteAllowance} votes to spend on the issues
            that matter most to them. Removing a vote gives it back.
          </p>
        )}
      </div>
    </header>
  );
}
