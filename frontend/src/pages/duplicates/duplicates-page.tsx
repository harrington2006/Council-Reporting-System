import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getDuplicateFlags,
  reviewDuplicate,
  type DuplicateOutcome,
} from "@/actions/duplicates";
import { useAuth } from "@/auth/use-auth";
import { MODERATOR_OR_ADMIN } from "@/lib/constants/roles";
import DuplicateReviewCard from "./duplicate-review-card";

const OUTCOME_NOTICES: Record<DuplicateOutcome, string> = {
  confirmed: "Duplicate confirmed. The two issues are now linked.",
  rejected: "Flag rejected. The issues stay separate.",
};

export default function DuplicatesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");

  const flags = useQuery({
    queryKey: ["duplicate-flags"],
    queryFn: ({ signal }) => getDuplicateFlags(signal),
  });

  async function review(flagId: number, outcome: DuplicateOutcome) {
    await reviewDuplicate(flagId, outcome);
    setNotice(OUTCOME_NOTICES[outcome]);
    await queryClient.invalidateQueries({ queryKey: ["duplicate-flags"] });
  }

  const canReview = user ? MODERATOR_OR_ADMIN.includes(user.role) : false;

  return (
    <section aria-labelledby="duplicates-heading" className="flex flex-col gap-6">
      <header className="space-y-1">
        <h1 id="duplicates-heading" className="text-3xl font-semibold tracking-tight">
          Possible duplicates
        </h1>
        <p className="text-sm text-muted-foreground">
          Reports flagged as the same problem. Issues are only linked once a
          moderator confirms the flag.
        </p>
      </header>

      {notice && <p role="status">{notice}</p>}

      {flags.isPending ? (
        <p role="status">Loading possible duplicates…</p>
      ) : flags.isError ? (
        <p role="alert">Could not load possible duplicates.</p>
      ) : flags.data.length === 0 ? (
        <p>No possible duplicates are waiting for review.</p>
      ) : (
        <ul className="grid gap-4">
          {flags.data.map((flag) => (
            <li key={flag.flag_id}>
              <DuplicateReviewCard
                flag={flag}
                canReview={canReview}
                onReview={(outcome) => review(flag.flag_id, outcome)}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
