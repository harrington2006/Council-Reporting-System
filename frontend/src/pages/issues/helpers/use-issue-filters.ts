import { useSearchParams } from "react-router";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/constants/issues";
import type { IssueCategory, IssueStatus } from "@/types";
import type { IssueFilterValues } from "./apply-issue-filters";

function isCategory(value: string | null): value is IssueCategory {
  return Object.keys(CATEGORY_LABELS).includes(value ?? "");
}

function isStatus(value: string | null): value is IssueStatus {
  return Object.keys(STATUS_LABELS).includes(value ?? "");
}

export function useIssueFilters() {
  const [params, setParams] = useSearchParams();

  const category = params.get("category");
  const status = params.get("status");
  const page = Number(params.get("page"));

  // returns the current filters applied
  const filters: IssueFilterValues = {
    keyword: params.get("q") ?? "",
    category: isCategory(category) ? category : "all",
    status: isStatus(status) ? status : "all",
    sort: params.get("sort") === "oldest" ? "oldest" : "newest",
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };

  const setFilters = (changes: Partial<IssueFilterValues>) => {
    const updatedFilters = { ...filters, page: 1, ...changes };
    console.log(updatedFilters);
    const searchParams = new URLSearchParams();

    // Omit empty and default values to keep the URL short.
    if (updatedFilters.keyword) searchParams.set("q", updatedFilters.keyword);
    if (updatedFilters.category !== "all")
      searchParams.set("category", updatedFilters.category);
    if (updatedFilters.status !== "all")
      searchParams.set("status", updatedFilters.status);
    if (updatedFilters.sort !== "newest")
      searchParams.set("sort", updatedFilters.sort);
    if (updatedFilters.page > 1)
      searchParams.set("page", String(updatedFilters.page));
    console.log(searchParams);

    setParams(searchParams, { replace: true });
  };

  const clearFilters = () =>
    setParams(new URLSearchParams(), { replace: true });

  const hasActiveFilters =
    filters.keyword !== "" ||
    filters.category !== "all" ||
    filters.status !== "all";

  return { filters, setFilters, clearFilters, hasActiveFilters };
}
