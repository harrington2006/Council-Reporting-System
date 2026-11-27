import { ArrowDownUp, Search } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  CATEGORY_OPTIONS,
  SORT_OPTIONS,
  STATUS_OPTIONS,
} from "@/lib/constants/issues";
import type { IssueFilterValues } from "../helpers/apply-issue-filters";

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
            onChange({
              category: event.target.value as IssueFilterValues["category"],
            })
          }
        >
          <option value="all">All categories</option>
          {CATEGORY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          className="h-8 w-full rounded-lg border border-input bg-background px-2.5 text-sm"
          value={filters.status}
          onChange={(event) =>
            onChange({
              status: event.target.value as IssueFilterValues["status"],
            })
          }
        >
          <option value="all">All statuses</option>
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <label className="relative">
          <ArrowDownUp className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <select
            aria-label="Sort issues"
            className="h-8 w-full rounded-lg border border-input bg-background pl-8 pr-2.5 text-sm"
            value={filters.sort}
            onChange={(event) =>
              onChange({
                sort: event.target.value as IssueFilterValues["sort"],
              })
            }
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </CardContent>
    </Card>
  );
}
