import type { IssueCategory, IssueStatus } from "../types";

// Single source of truth for display text: used by the badges and the filter dropdowns.
export const CATEGORY_LABELS: Record<IssueCategory, string> = {
  pothole: "Pothole",
  lighting: "Street lighting",
  litter: "Litter",
  other: "Other",
};

export const STATUS_LABELS: Record<IssueStatus, string> = {
  reported: "Reported",
  acknowledged: "Acknowledged",
  in_progress: "In progress",
  resolved: "Resolved",
  closed: "Closed",
};
