import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { useAuth } from "@/auth/use-auth";
import {
  getRemovedIssueReports,
  submitIssueAppeal,
  type RemovedIssueReport,
} from "@/actions/appeals";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CATEGORY_LABELS } from "@/lib/constants/issues";
import { formatDate } from "@/lib/format";

const ruleLabels: Record<number, string> = {
  1: "Protect personal information",
  2: "Be yourself",
  3: "Keep the platform lawful",
  4: "Share accurate information",
};

export default function AppealsPage() {
  const { user } = useAuth();
  const residentId = user?.role === "resident" ? user.id : undefined;
  const [result, setResult] = useState<{
    residentId: number;
    reports: RemovedIssueReport[];
    error?: string;
  } | null>(null);
  const currentResult =
    result?.residentId === residentId ? result : null;

  useEffect(() => {
    if (residentId === undefined) return;
    const currentResidentId = residentId;
    const controller = new AbortController();

    async function loadRemovedReports() {
      try {
        const reports = await getRemovedIssueReports(controller.signal);
        setResult({ residentId: currentResidentId, reports });
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setResult({
            residentId: currentResidentId,
            reports: [],
            error:
              loadError instanceof Error
                ? loadError.message
                : "Could not load removed issue reports.",
          });
        }
      }
    }

    void loadRemovedReports();
    return () => controller.abort();
  }, [residentId]);

  function updateAppeal(
    decisionId: number,
    appealId: number,
    reason: string,
  ) {
    setResult((previous) => {
      if (!previous || previous.residentId !== residentId) return previous;
      return {
        ...previous,
        reports: previous.reports.map((report) =>
          report.decision_id === decisionId
            ? {
                ...report,
                appeal_id: appealId,
                appeal_status: "pending",
                appeal_reason: reason,
              }
            : report,
        ),
      };
    });
  }

  if (!user || user.role !== "resident") {
    return (
      <section className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">Appeals</h1>
        <p>Removed issue reports and appeals are available to residents.</p>
        <Link to="/moderation" className="text-primary underline">
          Go to moderation
        </Link>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-5">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold tracking-tight">My appeals</h1>
        <p className="max-w-3xl text-muted-foreground">
          Reports removed by a moderator appear here with the rule and
          explanation. You can appeal each moderation decision once.
        </p>
      </header>

      {currentResult?.error && (
        <p role="alert">{currentResult.error}</p>
      )}
      {!currentResult && <p role="status">Loading removed reports…</p>}
      {currentResult && !currentResult.error && (
        currentResult.reports.length === 0 ? (
          <p>No issue reports have been removed from your account.</p>
        ) : (
          <ul className="grid gap-4">
            {currentResult.reports.map((report) => (
              <li key={report.decision_id}>
                <RemovedReportCard
                  report={report}
                  onAppealSubmitted={updateAppeal}
                />
              </li>
            ))}
          </ul>
        )
      )}
    </section>
  );
}

function RemovedReportCard({
  report,
  onAppealSubmitted,
}: {
  report: RemovedIssueReport;
  onAppealSubmitted: (
    decisionId: number,
    appealId: number,
    reason: string,
  ) => void;
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !reason.trim()) return;

    setSubmitting(true);
    setError("");
    try {
      const appeal = await submitIssueAppeal(
        report.decision_id,
        reason.trim(),
      );
      onAppealSubmitted(report.decision_id, appeal.appeal_id, reason.trim());
      setReason("");
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit the appeal.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">
          {CATEGORY_LABELS[report.category as keyof typeof CATEGORY_LABELS] ??
            report.category}{" "}
          · Issue #{report.issue_id}
        </p>
        <CardTitle>{report.issue_title}</CardTitle>
        <p className="text-sm text-muted-foreground">
          Report removed {formatDate(report.removed_at)} · {report.postcode}
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="whitespace-pre-wrap">{report.description}</p>

        <div className="rounded-lg bg-muted/50 p-3 text-sm">
          <p className="font-medium">
            Rule {report.rule_number}:{" "}
            {ruleLabels[report.rule_number] ?? "Community rules"}
          </p>
          <p className="mt-1">
            <span className="font-medium">Moderator comment:</span>{" "}
            {report.moderator_comment}
          </p>
        </div>

        {report.appeal_id !== null ? (
          <div className="space-y-2" role="status">
            <p className="font-medium capitalize">
              Appeal {report.appeal_status}
              {report.appeal_status === "accepted" &&
                " — the report has been restored."}
              {report.appeal_status === "rejected" &&
                " — the report remains removed."}
            </p>
            {report.appeal_reason && (
              <p>
                <span className="font-medium">Your appeal:</span>{" "}
                {report.appeal_reason}
              </p>
            )}
            {report.appeal_outcome_note && (
              <p>
                <span className="font-medium">Review comment:</span>{" "}
                {report.appeal_outcome_note}
              </p>
            )}
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-3">
            <div className="space-y-1">
              <label
                htmlFor={`appeal-reason-${report.decision_id}`}
                className="text-sm font-medium"
              >
                Why should this decision be reviewed?
              </label>
              <textarea
                id={`appeal-reason-${report.decision_id}`}
                required
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                disabled={submitting}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            {error && <p role="alert">{error}</p>}
            <Button
              type="submit"
              disabled={submitting || !reason.trim()}
            >
              {submitting ? "Submitting appeal…" : "Submit appeal"}
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  );
}
