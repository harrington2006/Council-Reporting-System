import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router";
import { describe, expect, it } from "vitest";
import type { DuplicateFlag } from "@/actions/duplicates";
import DuplicateReviewCard from "@/pages/duplicates/duplicate-review-card";

const flag: DuplicateFlag = {
  flag_id: 4,
  issue_id: 9,
  duplicate_of: 2,
  reason: "Same pothole outside the bus stop.",
  status: "pending",
  created_at: "2026-12-13 10:00:00.000",
  flagged_by: "Ben Hughes",
  issue_street: "Wivenhoe Road",
  issue_description: "Big hole in the road.",
  original_street: "Wivenhoe Road",
  original_description: "Deep pothole by the bus stop.",
};

function renderFor(canReview: boolean) {
  return renderToStaticMarkup(
    <MemoryRouter>
      <DuplicateReviewCard flag={flag} canReview={canReview} onReview={() => {}} />
    </MemoryRouter>,
  );
}

describe("DuplicateReviewCard", () => {
  it("shows both issues, the reason and who flagged it", () => {
    const markup = renderFor(true);

    expect(markup).toContain("Issue #9");
    expect(markup).toContain("Issue #2");
    expect(markup).toContain("Big hole in the road.");
    expect(markup).toContain("Deep pothole by the bus stop.");
    expect(markup).toContain("Same pothole outside the bus stop.");
    expect(markup).toContain("Ben Hughes");
  });

  it("gives moderators both review actions", () => {
    const markup = renderFor(true);

    expect(markup).toContain("Confirm and link");
    expect(markup).toContain("Not a duplicate");
  });

  it("shows other staff the flag without review actions", () => {
    const markup = renderFor(false);

    expect(markup).toContain("A moderator will confirm or reject this flag.");
    expect(markup).not.toContain("Confirm and link");
    expect(markup).not.toContain("Not a duplicate");
  });
});
