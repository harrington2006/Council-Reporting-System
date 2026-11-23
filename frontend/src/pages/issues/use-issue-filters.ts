import { useSearchParams } from "react-router";
import { CATEGORY_LABELS, STATUS_LABELS } from "../../lib/issue-labels";
import type { IssueCategory, IssueStatus } from "../../types";
import type { IssueFilterValues } from "./apply-issue-filters";

const isCategory = (value: string | null): value is IssueCategory =>
  value !== null && Object.hasOwn(CATEGORY_LABELS, value);
const isStatus = (value: string | null): value is IssueStatus =>
  value !== null && Object.hasOwn(STATUS_LABELS, value);

export function useIssueFilters() {
  const [params, setParams] = useSearchParams();

  const category = params.get("category");
  const status = params.get("status");
  const page = Number(params.get("page"));

  const filters: IssueFilterValues = {
    keyword: params.get("q") ?? "",
    category: isCategory(category) ? category : "all",
    status: isStatus(status) ? status : "all",
    sort: params.get("sort") === "oldest" ? "oldest" : "newest",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };

  const setFilters = (changes: Partial<IssueFilterValues>) => {
    const next = { ...filters, page: 1, ...changes };
    const search = new URLSearchParams();
    if (next.keyword) search.set("q", next.keyword);
    if (next.category !== "all") search.set("category", next.category);
    if (next.status !== "all") search.set("status", next.status);
    if (next.sort !== "newest") search.set("sort", next.sort);
    if (next.page > 1) search.set("page", String(next.page));
    setParams(search, { replace: true });
  };

  const clearFilters = () => setParams(new URLSearchParams(), { replace: true });

  const hasActiveFilters =
    filters.keyword !== "" || filters.category !== "all" || filters.status !== "all";

  return { filters, setFilters, clearFilters, hasActiveFilters };
}
