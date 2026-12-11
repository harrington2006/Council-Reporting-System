import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getAppeals,
  getModerationDecisions,
  reviewAppeal,
  type AppealOutcome,
} from "@/actions/appeals";
import { useAuth } from "@/auth/use-auth";
import AppealReviewCard from "./appeal-review-card";

const OUTCOME_NOTICES: Record<AppealOutcome, string> = {
  rejected: "Decision upheld. The content stays hidden.",
  accepted: "Decision overturned. The content is public again.",
};

export default function AppealReviewQueue() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");

  const appeals = useQuery({
    queryKey: ["appeals"],
    queryFn: ({ signal }) => getAppeals(signal),
  });
  const decisions = useQuery({
    queryKey: ["moderation-decisions"],
    queryFn: ({ signal }) => getModerationDecisions(signal),
  });

  async function review(appealId: number, outcome: AppealOutcome, note: string) {
    await reviewAppeal(appealId, outcome, note);
    setNotice(OUTCOME_NOTICES[outcome]);
    // An overturned issue becomes public again, so refresh the report list too.
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["appeals"] }),
      queryClient.invalidateQueries({ queryKey: ["issues"] }),
    ]);
  }

  if (!user || appeals.isPending || decisions.isPending) {
    return <p role="status">Loading appeals…</p>;
  }
  if (appeals.isError || decisions.isError) {
    return <p role="alert">Could not load appeals.</p>;
  }

  // Older appeals have no linked decision and cannot be reviewed.
  const pending = appeals.data.flatMap((appeal) => {
    const decision = decisions.data.find(
      (candidate) => candidate.decision_id === appeal.decision_id,
    );
    return appeal.status === "pending" && decision ? [{ appeal, decision }] : [];
  });

  return (
    <section aria-labelledby="appeal-review-heading" className="space-y-4">
      <header className="space-y-1">
        <h2 id="appeal-review-heading" className="text-xl font-semibold">
          Appeals to review
        </h2>
        <p className="text-sm text-muted-foreground">
          Uphold keeps the content hidden; overturn makes it public again.
        </p>
      </header>
      {notice && <p role="status">{notice}</p>}
      {pending.length === 0 ? (
        <p>No appeals are waiting for review.</p>
      ) : (
        <ul className="grid gap-4">
          {pending.map(({ appeal, decision }) => (
            <li key={appeal.appeal_id}>
              <AppealReviewCard
                appeal={appeal}
                decision={decision}
                reviewerId={user.id}
                onReview={(outcome, note) =>
                  review(appeal.appeal_id, outcome, note)
                }
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
