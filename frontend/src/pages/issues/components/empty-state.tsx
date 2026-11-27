import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ReportButton from "./report-button";

type EmptyStateProps = {
  hasActiveFilters: boolean;
  onClear: () => void;
  canReport: boolean;
};

export default function EmptyState({
  hasActiveFilters,
  onClear,
  canReport,
}: EmptyStateProps) {
  return (
    <Card>
      <CardContent className="flex flex-col items-center gap-3 py-10 text-center">
        <h2 className="font-semibold">
          {hasActiveFilters
            ? "No issues match those filters"
            : "No issues have been reported yet"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {hasActiveFilters
            ? "Try a different search, or clear the filters to see every report."
            : "Be the first to report a problem in your area."}
        </p>
        {hasActiveFilters ? (
          <Button variant="outline" onClick={onClear}>
            Clear filters
          </Button>
        ) : (
          canReport && <ReportButton />
        )}
      </CardContent>
    </Card>
  );
}
