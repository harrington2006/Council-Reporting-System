import { describe, expect, it } from "vitest";
import type { IssueSummary } from "@/lib/data/issues";
import {
  applyIssueFilters,
  type IssueFilterValues,
} from "../src/pages/issues/helpers/apply-issue-filters";

const issue = (id: number, overrides: Partial<IssueSummary> = {}): IssueSummary => ({
  issue_id: id,
  user_id: 1,
  category: "pothole",
  description: "d",
  street_name: "Mill Road",
  postcode: "CO1 1AA",
  photo_path: null,
  status: "reported",
  created_at: `2026-11-${10 + id} 09:00:00.000`,
  ...overrides,
});

const defaults: IssueFilterValues = {
  keyword: "",
  category: "all",
  status: "all",
  sort: "newest",
  page: 1,
};

describe("applyIssueFilters", () => {
  it("filters by category and status", () => {
    const issues = [
      issue(1),
      issue(2, { category: "litter" }),
      issue(3, { status: "resolved" }),
    ];
    expect(
      applyIssueFilters(issues, { ...defaults, category: "litter" }).items
        .map((item) => item.issue_id),
    ).toEqual([2]);
    expect(
      applyIssueFilters(issues, { ...defaults, status: "resolved" }).items
        .map((item) => item.issue_id),
    ).toEqual([3]);
  });

  it("sorts newest first, or oldest first on request", () => {
    const issues = [issue(1), issue(2), issue(3)];
    expect(applyIssueFilters(issues, defaults).items.map((item) => item.issue_id))
      .toEqual([3, 2, 1]);
    expect(applyIssueFilters(issues, { ...defaults, sort: "oldest" }).items
      .map((item) => item.issue_id)).toEqual([1, 2, 3]);
  });

  it("pages the results and clamps an out-of-range page", () => {
    const issues = Array.from({ length: 12 }, (_, index) => issue(index + 1));
    const last = applyIssueFilters(issues, { ...defaults, page: 99 });
    expect(last.page).toBe(2);
    expect(last.items).toHaveLength(2);
    expect(last.pageCount).toBe(2);
  });

  it("does not mutate the input array", () => {
    const issues = [issue(1), issue(2)];
    applyIssueFilters(issues, defaults);
    expect(issues.map((item) => item.issue_id)).toEqual([1, 2]);
  });
});
