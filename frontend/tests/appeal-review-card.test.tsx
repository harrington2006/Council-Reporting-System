import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { Appeal } from "@/actions/appeals";
import AppealReviewCard, {
  type AppealDecision,
} from "@/pages/moderation/appeal-review-card";

const appeal: Appeal = {
  appeal_id: 4,
  user_id: 2,
  issue_id: 9,
  decision_id: 1,
  reason: "I removed the phone number.",
  status: "pending",
  created_at: "2026-12-11 10:00:00.000",
  reviewed_by: null,
  outcome_note: null,
  reviewed_at: null,
};

const decision: AppealDecision = {
  decision_id: 1,
  moderator_id: 3,
  issue_id: 9,
  post_id: null,
  rule_number: 2,
  reason: "Contains personal contact details.",
};

function renderFor(reviewerId: number) {
  return renderToStaticMarkup(
    <AppealReviewCard
      appeal={appeal}
      decision={decision}
      reviewerId={reviewerId}
      onReview={() => {}}
    />,
  );
}

describe("AppealReviewCard", () => {
  it("shows the decision, the appeal and both review actions", () => {
    const markup = renderFor(5);

    expect(markup).toContain("Issue #9");
    expect(markup).toContain("Rule 2");
    expect(markup).toContain("Contains personal contact details.");
    expect(markup).toContain("I removed the phone number.");
    expect(markup).toContain('name="outcome_note"');
    expect(markup).toContain("Uphold decision");
    expect(markup).toContain("Overturn decision");
  });

  it("keeps the review buttons disabled until a note is written", () => {
    expect(renderFor(5).match(/ disabled=""/g)).toHaveLength(2);
  });

  it("does not let a moderator review an appeal against their own decision", () => {
    const markup = renderFor(3);

    expect(markup).toContain("Another moderator must review this appeal.");
    expect(markup).not.toContain("Uphold decision");
    expect(markup).not.toContain("Overturn decision");
  });
});
