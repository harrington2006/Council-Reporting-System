import { useState, type FormEvent } from "react";
import { Activity } from "lucide-react";
import { updateIssueStatus } from "@/actions/issues";
import { useAuth } from "@/auth/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { STATUS_OPTIONS } from "@/lib/constants/issues";
import type { IssueStatus } from "@/types";

export default function StatusControl({
  issueId,
  status,
  onUpdated,
}: {
  issueId: string;
  status: IssueStatus;
  onUpdated: () => void;
}) {
  const { user } = useAuth();
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");

  if (user?.role !== "council_officer") return null;

  async function saveStatus(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (updating) return;
    const chosen = new FormData(event.currentTarget).get("status") as IssueStatus;
    setUpdating(true);
    setError("");
    try {
      await updateIssueStatus(issueId, chosen);
      onUpdated();
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not update the status.",
      );
    } finally {
      setUpdating(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="inline-flex items-center gap-2">
            <Activity className="size-4.5 text-muted-foreground" aria-hidden />
            Update status
          </h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={saveStatus} className="flex flex-col gap-3">
          <label htmlFor="issue-status" className="sr-only">
            Status
          </label>
          <select
            id="issue-status"
            name="status"
            defaultValue={status}
            disabled={updating}
            className="h-8 rounded-lg border bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            {STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <Button type="submit" className="self-end" disabled={updating}>
            {updating ? "Updating…" : "Update status"}
          </Button>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </form>
      </CardContent>
    </Card>
  );
}
