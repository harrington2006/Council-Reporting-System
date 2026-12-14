import { apiUrl } from "@/lib/api-url";
import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { authHeaders } from "@/auth/auth-api";
import { getModerationQueue, markIssueCompliant } from "@/actions/moderation";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CATEGORY_LABELS } from "@/lib/constants/issues";
import { formatDate } from "@/lib/format";
import type { IssueSummary } from "@/lib/data/issues";

type ReviewOutcome = "" | "compliant" | "violation";

const ruleLabels = {
  1: "Protect personal information",
  2: "Be yourself",
  3: "Keep the platform lawful",
  4: "Share accurate information",
};

export default function ModerationQueue() {
  const issues = useQuery({
    queryKey: ["moderation-queue"],
    queryFn: ({ signal }) => getModerationQueue(signal),
  });
  const queryClient = useQueryClient();
  const [notice, setNotice] = useState("");

  async function recordCompliantReview(issueId: number) {
    await markIssueCompliant(issueId);
    setNotice("Review recorded. The report remains public.");
    await queryClient.invalidateQueries({ queryKey: ["moderation-queue"] });
  }

  async function recordViolation() {
    setNotice("Moderation decision recorded. The report is no longer public.");
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["moderation-queue"] }),
      queryClient.invalidateQueries({ queryKey: ["issues"] }),
    ]);
  }

  if (issues.isPending) {
    return <p role="status">Loading reports for review…</p>;
  }
  if (issues.isError) {
    return (
      <div>
        <p role="alert">Could not load reports for review.</p>
        <Button type="button" variant="outline" onClick={() => void issues.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <section aria-labelledby="moderation-queue-heading" className="space-y-4">
      <header className="space-y-1">
        <h2 id="moderation-queue-heading" className="text-xl font-semibold">
          Reports for review
        </h2>
        <p className="text-sm text-muted-foreground">
          Reports that follow the rules stay public. If a report violates a
          rule, record the reason to remove it from public issues.
        </p>
      </header>

      {notice && <p role="status">{notice}</p>}
      {issues.data.length === 0 ? (
        <p>No public reports need review.</p>
      ) : (
        <ul className="grid gap-4">
          {issues.data.map((issue) => (
            <li key={issue.issue_id}>
              <IssueReviewCard
                issue={issue}
                onCompliant={() => recordCompliantReview(issue.issue_id)}
                onViolationRecorded={() => void recordViolation()}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function IssueReviewCard({
  issue,
  onCompliant,
  onViolationRecorded,
}: {
  issue: IssueSummary;
  onCompliant: () => Promise<void>;
  onViolationRecorded: () => void;
}) {
  const [outcome, setOutcome] = useState<ReviewOutcome>("");
  const [ruleNumber, setRuleNumber] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submitReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (submitting) {
      return;
    }
    if (outcome === "compliant") {
      setSubmitting(true);
      try {
        await onCompliant();
      } catch (submitError) {
        setError(
          submitError instanceof Error
            ? submitError.message
            : "Could not record the moderation review.",
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (outcome !== "violation" || !ruleNumber || !reason.trim() || submitting) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(apiUrl("/api/moderation/decisions"), {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({
          issue_id: issue.issue_id,
          rule_number: Number(ruleNumber),
          reason: reason.trim(),
        }),
      });

      if (!response.ok) {
        const body: { detail?: unknown } | null = await response
          .json()
          .catch(() => null);
        throw new Error(
          typeof body?.detail === "string"
            ? body.detail
            : "Could not record the moderation decision.",
        );
      }

      onViolationRecorded();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not record the moderation decision.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  const issueLabel = `Issue #${issue.issue_id}`;

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">
            {CATEGORY_LABELS[issue.category] ?? issue.category} · {issueLabel}
          </p>
          <h3 className="font-semibold">{issue.street_name}</h3>
          <p className="text-sm text-muted-foreground">
            {issue.postcode} · Reported {formatDate(issue.created_at)}
          </p>
          <p className="pt-2">{issue.description}</p>
        </div>

        <form onSubmit={submitReview} className="space-y-3 border-t pt-4">
          <fieldset className="space-y-2" disabled={submitting}>
            <legend className="font-medium">Does this report follow the rules?</legend>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={`outcome-${issue.issue_id}`}
                value="compliant"
                checked={outcome === "compliant"}
                onChange={() => setOutcome("compliant")}
              />
              Yes — keep it public
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="radio"
                name={`outcome-${issue.issue_id}`}
                value="violation"
                checked={outcome === "violation"}
                onChange={() => setOutcome("violation")}
              />
              No — it violates a rule
            </label>
          </fieldset>

          {outcome === "violation" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor={`rule-${issue.issue_id}`} className="text-sm font-medium">
                  Rule violated
                </label>
                <select
                  id={`rule-${issue.issue_id}`}
                  required
                  value={ruleNumber}
                  onChange={(event) => setRuleNumber(event.target.value)}
                  disabled={submitting}
                  className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Select a rule</option>
                  {Object.entries(ruleLabels).map(([number, label]) => (
                    <option key={number} value={number}>
                      Rule {number}: {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label
                  htmlFor={`reason-${issue.issue_id}`}
                  className="text-sm font-medium"
                >
                  Reason
                </label>
                <textarea
                  id={`reason-${issue.issue_id}`}
                  required
                  minLength={1}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  disabled={submitting}
                  placeholder="Explain why this report violates the rule."
                  rows={2}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {error && <p role="alert">{error}</p>}
          {outcome === "compliant" && (
            <p className="text-sm text-muted-foreground">
              Confirming keeps this report public and removes it from the review
              queue.
            </p>
          )}
          <Button
            type="submit"
            disabled={
              submitting ||
              !outcome ||
              (outcome === "violation" && (!ruleNumber || !reason.trim()))
            }
          >
            {submitting
              ? "Recording…"
              : outcome === "compliant"
                ? "Confirm: keep public"
                : outcome === "violation"
                  ? "Record decision and remove report"
                  : "Choose a review outcome"}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}