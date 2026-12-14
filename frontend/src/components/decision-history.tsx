import { apiUrl } from "@/lib/api-url";
import { useEffect, useState } from "react";
import { authHeaders } from "@/auth/auth-api";
import { useAuth } from "@/auth/use-auth";

type ModerationDecision = {
  decision_id: number;
  moderator_id: number;
  issue_id: number | null;
  post_id: number | null;
  issue_title: string | null;
  rule_number: number;
  reason: string;
  created_at: string;
};

function formatCreatedAt(value: string) {
  return new Date(`${value.replace(" ", "T")}Z`).toLocaleString();
}

export default function DecisionHistory() {
  const { user } = useAuth();
  const moderatorId = user?.id;
  const [history, setHistory] = useState<{
    moderatorId: number;
    decisions: ModerationDecision[];
    error?: string;
  } | null>(null);
  const currentHistory =
    history?.moderatorId === moderatorId ? history : null;

  useEffect(() => {
    if (moderatorId === undefined) return;
    const currentModeratorId = moderatorId;

    const controller = new AbortController();

    async function loadDecisions() {
      try {
        const response = await fetch(apiUrl("/api/moderation/decisions"), {
          headers: authHeaders(),
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load moderation history.");

        const allDecisions: ModerationDecision[] = await response.json();
        setHistory({
          moderatorId: currentModeratorId,
          decisions: allDecisions.filter(
            (decision) => decision.moderator_id === currentModeratorId,
          ),
        });
      } catch (loadError) {
        if (!controller.signal.aborted) {
          setHistory({
            moderatorId: currentModeratorId,
            decisions: [],
            error:
              loadError instanceof Error
                ? loadError.message
                : "Could not load moderation history.",
          });
        }
      }
    }

    void loadDecisions();
    return () => controller.abort();
  }, [moderatorId]);

  return (
    <section aria-labelledby="decision-history-heading">
      <h2 id="decision-history-heading" className="text-xl font-semibold">
        Decision history
      </h2>
      {!user && <p role="alert">Sign in to view your moderation history.</p>}
      {currentHistory?.error && (
        <p role="alert">{currentHistory.error}</p>
      )}
      {!currentHistory && user && (
        <p role="status">Loading moderation history…</p>
      )}
      {currentHistory && !currentHistory.error && (
        currentHistory.decisions.length === 0 ? (
          <p>No moderation decisions have been made by you yet.</p>
        ) : (
          <ul className="mt-4 grid gap-3">
            {currentHistory.decisions.map((decision) => {
              const target = decision.issue_id !== null
                ? `Issue #${decision.issue_id}`
                : `Post #${decision.post_id}`;

              return (
                <li
                  key={decision.decision_id}
                  className="rounded-xl border border-border p-4"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-medium">
                      {target} · Rule {decision.rule_number}
                    </h3>
                    <time
                      className="text-sm text-muted-foreground"
                      dateTime={decision.created_at.replace(" ", "T") + "Z"}
                    >
                      {formatCreatedAt(decision.created_at)}
                    </time>
                  </div>
                  <p className="mt-2 text-sm text-muted-foreground">
                    {decision.reason}
                  </p>
                </li>
              );
            })}
          </ul>
        )
      )}
    </section>
  );
}
