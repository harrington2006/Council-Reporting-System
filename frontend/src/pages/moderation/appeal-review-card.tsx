import { useState } from "react";
import type {
  Appeal,
  AppealOutcome,
  ModerationDecision,
} from "@/actions/appeals";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatDate } from "@/lib/format";

export type AppealDecision = Omit<ModerationDecision, "created_at">;

type AppealReviewCardProps = {
  appeal: Appeal;
  decision: AppealDecision;
  reviewerId: number;
  onReview: (outcome: AppealOutcome, note: string) => void | Promise<void>;
};

export default function AppealReviewCard({
  appeal,
  decision,
  reviewerId,
  onReview,
}: AppealReviewCardProps) {
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // The backend refuses this too; hiding the buttons just explains why.
  const ownDecision = decision.moderator_id === reviewerId;
  const target =
    decision.issue_id !== null
      ? `Issue #${decision.issue_id}`
      : `Post #${decision.post_id}`;

  async function review(outcome: AppealOutcome) {
    setError("");
    setSubmitting(true);
    try {
      await onReview(outcome, note.trim());
    } catch (reviewError) {
      setError(
        reviewError instanceof Error
          ? reviewError.message
          : "Could not review the appeal.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const canSubmit = note.trim() !== "" && !submitting;

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            Appeal #{appeal.appeal_id} · {target} · Rule {decision.rule_number}
          </p>
          <p className="text-sm text-muted-foreground">
            Appealed {formatDate(appeal.created_at)}
          </p>
        </div>

        <dl className="space-y-2">
          <div>
            <dt className="text-sm font-medium">Moderator's reason</dt>
            <dd>{decision.reason}</dd>
          </div>
          <div>
            <dt className="text-sm font-medium">Resident's appeal</dt>
            <dd>{appeal.reason}</dd>
          </div>
        </dl>

        {ownDecision ? (
          <p className="border-t pt-4 text-sm text-muted-foreground">
            You made this decision. Another moderator must review this appeal.
          </p>
        ) : (
          <div className="space-y-3 border-t pt-4">
            <div className="space-y-1">
              <label
                htmlFor={`outcome-note-${appeal.appeal_id}`}
                className="text-sm font-medium"
              >
                Outcome note
              </label>
              <textarea
                id={`outcome-note-${appeal.appeal_id}`}
                name="outcome_note"
                required
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Explain your decision to the resident."
                rows={2}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!canSubmit}
                onClick={() => void review("rejected")}
              >
                Uphold decision
              </Button>
              <Button
                type="button"
                disabled={!canSubmit}
                onClick={() => void review("accepted")}
              >
                Overturn decision
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
