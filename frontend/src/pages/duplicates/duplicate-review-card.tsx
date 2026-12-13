import { useState } from "react";
import { Link } from "react-router";
import type { DuplicateFlag, DuplicateOutcome } from "@/actions/duplicates";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/format";

type DuplicateReviewCardProps = {
  flag: DuplicateFlag;
  // Council officers can see the queue, but only moderators decide.
  canReview: boolean;
  onReview: (outcome: DuplicateOutcome) => void | Promise<void>;
};

function IssueSummary({
  label,
  issueId,
  street,
  description,
}: {
  label: string;
  issueId: number;
  street: string;
  description: string;
}) {
  return (
    <div className="flex-1 space-y-1 rounded-lg border p-3">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <Link
        to={`/issues-detail/${issueId}`}
        className="font-medium text-primary underline underline-offset-4"
      >
        Issue #{issueId} · {street}
      </Link>
      <p className="line-clamp-3 text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

export default function DuplicateReviewCard({
  flag,
  canReview,
  onReview,
}: DuplicateReviewCardProps) {
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function review(outcome: DuplicateOutcome) {
    setError("");
    setSubmitting(true);
    try {
      await onReview(outcome);
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not review the possible duplicate.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Possible duplicate #{flag.flag_id}
          </p>
          <p className="text-sm text-muted-foreground">
            Flagged by {flag.flagged_by} on {formatDate(flag.created_at)}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <IssueSummary
            label="This report"
            issueId={flag.issue_id}
            street={flag.issue_street}
            description={flag.issue_description}
          />
          <IssueSummary
            label="May be a duplicate of"
            issueId={flag.duplicate_of}
            street={flag.original_street}
            description={flag.original_description}
          />
        </div>

        <dl>
          <dt className="text-sm font-medium">Why it was flagged</dt>
          <dd>{flag.reason}</dd>
        </dl>

        {canReview ? (
          <div className="space-y-3 border-t pt-4">
            {error && <p role="alert">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => void review("rejected")}
              >
                Not a duplicate
              </Button>
              <Button
                type="button"
                disabled={submitting}
                onClick={() => void review("confirmed")}
              >
                Confirm and link
              </Button>
            </div>
          </div>
        ) : (
          <p className="border-t pt-4 text-sm text-muted-foreground">
            A moderator will confirm or reject this flag.
          </p>
        )}
      </CardContent>
    </Card>
  );
}
