import { ArrowDownUp, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { CATEGORY_LABELS, STATUS_LABELS } from "../../lib/issue-labels";
import type { IssueFilterValues } from "./apply-issue-filters";

type Option = { value: string; label: string };

const toOptions = (labels: Record<string, string>, allLabel: string): Option[] => [
  { value: "all", label: allLabel },
  ...Object.entries(labels).map(([value, label]) => ({ value, label })),
];

const CATEGORY_OPTIONS = toOptions(CATEGORY_LABELS, "All categories");
const STATUS_OPTIONS = toOptions(STATUS_LABELS, "All statuses");
const SORT_OPTIONS: Option[] = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

type IssueFiltersProps = {
  filters: IssueFilterValues;
  onChange: (changes: Partial<IssueFilterValues>) => void;
};

export default function IssueFilters({ filters, onChange }: IssueFiltersProps) {
  return (
    <Card>
      <CardContent className="grid gap-3 md:grid-cols-[minmax(0,1fr)_repeat(3,11rem)]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search issues"
            placeholder="Search descriptions"
            className="pl-9"
            value={filters.keyword}
            onChange={(event) => onChange({ keyword: event.target.value })}
          />
        </div>
        <select
          aria-label="Filter by category"
          className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
          value={filters.category}
          onChange={(event) =>
            onChange({ category: event.target.value as IssueFilterValues["category"] })
          }
        >
          {CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
          value={filters.status}
          onChange={(event) =>
            onChange({ status: event.target.value as IssueFilterValues["status"] })
          }
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <label className="relative">
          <ArrowDownUp className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <select
            aria-label="Sort issues"
            className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-2.5 text-sm"
            value={filters.sort}
            onChange={(event) =>
              onChange({ sort: event.target.value as IssueFilterValues["sort"] })
            }
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
      </CardContent>
    </Card>
  );
}
