import { apiUrl } from "@/lib/api-url";
import { useState } from "react";
import { ChevronRight, Copy, ThumbsUp } from "lucide-react";
import { Link } from "react-router";
import { useAuth } from "@/auth/use-auth";
import { authHeaders } from "@/auth/auth-api";
import StatusBadge from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS } from "@/lib/constants/issues";
import { cn } from "cn";
import type { IssueDetail } from "../mock-issue";
import { formatLongDate } from "../format";
import FlagDuplicateForm from "./flag-duplicate-form";

export default function IssueHeader({
  issue,
  issueId,
  onDuplicateFlagged,
}: {
  issue: IssueDetail;
  issueId: string;
  onDuplicateFlagged: () => void;
}) {
  const { user } = useAuth();
  const [flagging, setFlagging] = useState(false);
  const [hasVoted, setHasVoted] = useState(issue.hasVoted);
  const [votes, setVotes] = useState(issue.votes);
  const [voteError, setVoteError] = useState("");
  const [voteUpdating, setVoteUpdating] = useState(false);

  async function toggleVote() {
    if (voteUpdating) return;
    setVoteUpdating(true);
    setVoteError("");
    try {
      const response = await fetch(apiUrl(`/api/issues/${issueId}/votes`), {
        method: hasVoted ? "DELETE" : "POST",
        headers: authHeaders(),
      });
      if (!response.ok) throw new Error("Could not update your vote.");
      const result: { votes: number; has_voted: boolean } = await response.json();
      setVotes(result.votes);
      setHasVoted(result.has_voted);
    } catch (caught) {
      setVoteError(
        caught instanceof Error ? caught.message : "Could not update your vote.",
      );
    } finally {
      setVoteUpdating(false);
    }
  }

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
          {user && (
            <Button
              variant="outline"
              size="sm"
              aria-expanded={flagging}
              onClick={() => setFlagging((open) => !open)}
            >
              <Copy />
              Flag possible duplicate
            </Button>
          )}
        </div>
      </div>

      {flagging && (
        <FlagDuplicateForm
          issueId={issue.id}
          onCancel={() => setFlagging(false)}
          onFlagged={() => {
            setFlagging(false);
            onDuplicateFlagged();
          }}
        />
      )}

      <div className="flex flex-col items-end gap-1">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-sm">
            <ThumbsUp
              className={cn("size-4", hasVoted && "fill-primary text-primary")}
              aria-hidden
            />
            {votes} {votes === 1 ? "vote" : "votes"}
          </span>
          {user?.role === "resident" && (
            <Button
              variant={hasVoted ? "secondary" : "outline"}
              size="sm"
              aria-pressed={hasVoted}
              disabled={voteUpdating}
              onClick={() => void toggleVote()}
            >
              {hasVoted ? "Remove vote" : "Vote for issue"}
            </Button>
          )}
        </div>
        {voteError && (
          <p role="alert" className="text-xs text-destructive">
            {voteError}
          </p>
        )}
      </div>
    </header>
  );
}
