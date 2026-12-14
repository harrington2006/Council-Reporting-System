import type { IssueCategory, IssueStatus } from "@/types";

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

export const CATEGORY_OPTIONS = [
  ...Object.entries(CATEGORY_LABELS).map(([value, label]) => ({ value, label })),
];

export const STATUS_OPTIONS = [
  ...Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
];

export const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

// Where the location picker opens before a pin is dropped (Colchester, CO4).
export const DEFAULT_MAP_CENTER = { lng: 0.9, lat: 51.889 };
