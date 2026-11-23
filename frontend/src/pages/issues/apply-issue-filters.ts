import type { IssueSummary } from "../../api/issues";
import type { IssueCategory, IssueStatus } from "../../types";

export type IssueFilterValues = {
  keyword: string;
  category: IssueCategory | "all";
  status: IssueStatus | "all";
  sort: "newest" | "oldest";
  page: number;
};

export type IssueFilterResult = {
  items: IssueSummary[];
  total: number;
  page: number;
  pageCount: number;
};

const PAGE_SIZE = 10;

export function applyIssueFilters(
  issues: IssueSummary[],
  filters: IssueFilterValues,
): IssueFilterResult {
  const keyword = filters.keyword.trim().toLowerCase();
  const filtered = issues.filter((issue) => {
    const matchesKeyword =
      !keyword ||
      `${issue.description} ${issue.street_name} ${issue.postcode}`
        .toLowerCase()
        .includes(keyword);
    const matchesCategory =
      filters.category === "all" || issue.category === filters.category;
    const matchesStatus =
      filters.status === "all" || issue.status === filters.status;
    return matchesKeyword && matchesCategory && matchesStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    const timestamp = (value: string) =>
      new Date(value.replace(" ", "T")).getTime();
    const difference =
      timestamp(a.created_at) - timestamp(b.created_at);
    return filters.sort === "oldest" ? difference : -difference;
  });

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const page = Math.min(filters.page, pageCount);
  const start = (page - 1) * PAGE_SIZE;

  return {
    items: sorted.slice(start, start + PAGE_SIZE),
    total: sorted.length,
    page,
    pageCount,
  };
}
