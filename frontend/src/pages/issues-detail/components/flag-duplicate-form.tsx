import { useEffect, useState, type FormEvent } from "react";
import { flagDuplicate } from "@/actions/duplicates";
import { Button } from "@/components/ui/button";
import { getIssues, type IssueSummary } from "@/lib/data/issues";

export default function FlagDuplicateForm({
  issueId,
  onFlagged,
  onCancel,
}: {
  issueId: number;
  onFlagged: () => void;
  onCancel: () => void;
}) {
  const [others, setOthers] = useState<IssueSummary[] | null>(null);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getIssues()
      .then((issues) => {
        if (!cancelled) {
          setOthers(issues.filter((issue) => issue.issue_id !== issueId));
        }
      })
      .catch(() => {
        if (!cancelled) setError("Could not load other issues to choose from.");
      });
    return () => {
      cancelled = true;
    };
  }, [issueId]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setError("");
    try {
      await flagDuplicate(
        issueId,
        Number(form.get("duplicate_of")),
        String(form.get("reason")).trim(),
      );
      onFlagged();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not flag the possible duplicate.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={(event) => void submit(event)}
      aria-label="Flag possible duplicate"
      className="flex flex-col gap-3 rounded-lg border p-4"
    >
      <p className="text-sm text-muted-foreground">
        A moderator checks every flag before the issues are linked.
      </p>
      <div className="flex flex-col gap-1">
        <label htmlFor="duplicate-of" className="text-sm font-medium">
          Same problem as
        </label>
        <select
          id="duplicate-of"
          name="duplicate_of"
          required
          disabled={others === null || submitting}
          defaultValue=""
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="" disabled>
            {others === null ? "Loading issues…" : "Choose an issue"}
          </option>
          {others?.map((issue) => (
            <option key={issue.issue_id} value={issue.issue_id}>
              #{issue.issue_id} · {issue.street_name}, {issue.postcode} ·{" "}
              {issue.description.slice(0, 60)}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="duplicate-reason" className="text-sm font-medium">
          Why do you think it is the same?
        </label>
        <textarea
          id="duplicate-reason"
          name="reason"
          required
          rows={2}
          disabled={submitting}
          placeholder="e.g. Same pothole outside the bus stop."
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={submitting || others === null}>
          Send for review
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
