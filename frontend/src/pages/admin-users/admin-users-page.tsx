import { apiUrl } from "@/lib/api-url";
import { useEffect, useState } from "react";
import { AlertCircle, Clock3, CheckCircle2, Layers3 } from "lucide-react";
import { Link } from "react-router";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CATEGORY_LABELS, STATUS_LABELS } from "@/lib/constants/issues";
import { formatDate } from "@/lib/format";
import type { IssueCategory, IssueStatus } from "@/types";

type DashboardIssue = {
  issue_id: number;
  category: IssueCategory;
  description: string;
  street_name: string;
  postcode: string;
  status: IssueStatus;
  created_at: string;
};

type DashboardData = {
  total_reports: number;
  unresolved_issues: number;
  resolved_closed: number;
  average_response_days: number | null;
  themes: { category: IssueCategory; count: number }[];
  unresolved: DashboardIssue[];
};

export default function AdminUsersPage() {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function loadDashboard() {
      setError("");
      try {
        const response = await fetch(apiUrl("/api/dashboard/"), { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load dashboard data.");
        setDashboard(await response.json());
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setDashboard(null);
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load dashboard data.",
          );
        }
      }
    }
    void loadDashboard();
    return () => controller.abort();
  }, [reloadKey]);

  if (error) {
    return (
      <div className="space-y-4" role="alert">
        <h1 className="text-3xl font-semibold tracking-tight">Administration</h1>
        <p>{error}</p>
        <Button type="button" variant="outline" onClick={() => setReloadKey((key) => key + 1)}>
          Try again
        </Button>
      </div>
    );
  }

  if (!dashboard) {
    return (
      <div className="space-y-4" role="status" aria-live="polite">
        <h1 className="text-3xl font-semibold tracking-tight">Administration</h1>
        <p className="text-muted-foreground">Loading dashboard…</p>
      </div>
    );
  }

  const maxThemeCount = Math.max(1, ...dashboard.themes.map((theme) => theme.count));

  const stats = [
    {
      label: "Total reports",
      value: dashboard.total_reports,
      note: "Recorded community issues",
      icon: Layers3,
    },
    {
      label: "Unresolved issues",
      value: dashboard.unresolved_issues,
      note: "Still need an action or response",
      icon: AlertCircle,
    },
    {
      label: "Resolved / closed",
      value: dashboard.resolved_closed,
      note: "Issues marked as completed",
      icon: CheckCircle2,
    },
    {
      label: "Average response time",
      value:
        dashboard.average_response_days === null
          ? "—"
          : `${dashboard.average_response_days}`,
      unit: dashboard.average_response_days === null ? "" : " days",
      note: "Based on issues with an official response",
      icon: Clock3,
    },
  ];

  return (
    <div className="flex flex-col gap-8">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Administration
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          Community dashboard
        </h1>
        <p className="mt-1 text-muted-foreground">
          Monitor issue themes, response performance and work that remains unresolved.
        </p>
      </header>

      <section
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        aria-label="Community statistics"
      >
        {stats.map(({ label, value, unit, note, icon: Icon }) => (
          <Card key={label}>
            <CardHeader className="flex flex-row items-start justify-between">
              <CardDescription>{label}</CardDescription>
              <span className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" />
              </span>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tracking-tight">
                {value}
                {unit && <span className="ml-1 text-base font-medium">{unit}</span>}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">{note}</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(280px,.85fr)]">
        <Card>
          <CardHeader>
            <CardTitle>What residents are reporting</CardTitle>
            <CardDescription>Issue themes based on current public reports.</CardDescription>
          </CardHeader>
          <CardContent>
            {dashboard.themes.length === 0 ? (
              <p className="text-muted-foreground">No reports yet.</p>
            ) : (
              <div className="grid gap-4">
                {dashboard.themes.map((theme) => (
                  <div key={theme.category} className="grid grid-cols-[130px_1fr_24px] items-center gap-3">
                    <span className="text-sm">
                      {CATEGORY_LABELS[theme.category] ?? theme.category}
                    </span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${(theme.count / maxThemeCount) * 100}%` }}
                      />
                    </div>
                    <strong className="text-right text-sm">{theme.count}</strong>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unresolved issues</CardTitle>
            <CardDescription>
              Recent reports that still need action.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {dashboard.unresolved.length === 0 ? (
              <p className="text-muted-foreground">No unresolved issues.</p>
            ) : (
              <ul className="divide-y">
                {dashboard.unresolved.map((issue) => (
                  <li key={issue.issue_id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <Link
                        to={`/issues-detail/${issue.issue_id}`}
                        className="group min-w-0 flex-1 rounded-md"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-medium group-hover:text-primary">
                              {issue.street_name}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {CATEGORY_LABELS[issue.category]} ·{" "}
                              {STATUS_LABELS[issue.status]}
                            </p>
                          </div>
                          <time className="shrink-0 text-xs text-muted-foreground">
                            {formatDate(issue.created_at)}
                          </time>
                        </div>
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
