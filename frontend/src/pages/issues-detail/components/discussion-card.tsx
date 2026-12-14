import { apiUrl } from "@/lib/api-url";
import { useState, type FormEvent } from "react";
import { MessageSquareText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants/roles";
import { authHeaders } from "@/auth/auth-api";
import { useAuth } from "@/auth/use-auth";
import { cn } from "cn";
import {
  CONTRIBUTION_TYPES,
  type Contribution,
  type ContributionType,
} from "../mock-issue";
import { formatRelative } from "../format";

const MAX_LENGTH = 2000;

const TYPE_LABELS: Record<ContributionType, string> = {
  proposal: "Proposal",
  question: "Question",
  evidence: "Evidence",
  concern: "Concern",
};

// Type is shown as text; the colour is only an extra cue.
const TYPE_STYLES: Record<ContributionType, string> = {
  proposal: "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200",
  question: "bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200",
  evidence: "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
  concern: "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-200",
};

type Filter = "all" | ContributionType;

export default function DiscussionCard({
  initial,
  issueId,
}: {
  initial: Contribution[];
  issueId: string;
}) {
  const { user } = useAuth();
  const [contributions, setContributions] = useState(initial);
  const [type, setType] = useState<ContributionType>("proposal");
  const [text, setText] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const visible =
    filter === "all" ? contributions : contributions.filter((c) => c.type === filter);

  async function addContribution(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || submitting) return;
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch(apiUrl(`/api/issues/${issueId}/comments`), {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ post_type: type, text: trimmed }),
      });
      if (!response.ok) throw new Error("Could not post your contribution.");
      const post: { post_id: number; post_type: ContributionType; text: string } =
        await response.json();
      setContributions((current) => [
        {
          id: post.post_id,
          type: post.post_type,
          author: "You",
          role: "resident",
          text: post.text,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ]);
      setText("");
    } catch (caught) {
      setSubmitError(
        caught instanceof Error ? caught.message : "Could not post your contribution.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="inline-flex items-center gap-2">
            <MessageSquareText className="size-4.5 text-muted-foreground" aria-hidden />
            Structured discussion
          </h2>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {user?.role === "resident" && (
          <form
            onSubmit={addContribution}
            className="flex flex-col gap-3 rounded-lg border p-4"
            aria-labelledby="add-contribution-heading"
          >
            <h3 id="add-contribution-heading" className="font-semibold">
              Add to the discussion
            </h3>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="flex flex-col gap-1.5 sm:w-40">
                <label htmlFor="contribution-type">Contribution type</label>
                <select
                  id="contribution-type"
                  value={type}
                  onChange={(event) =>
                    setType(event.target.value as ContributionType)
                  }
                  className="h-8 rounded-lg border bg-background px-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                >
                  {CONTRIBUTION_TYPES.map((value) => (
                    <option key={value} value={value}>
                      {TYPE_LABELS[value]}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-1 flex-col gap-1.5">
                <label htmlFor="contribution-text">Your contribution</label>
                <textarea
                  id="contribution-text"
                  rows={3}
                  maxLength={MAX_LENGTH}
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Share a useful question, piece of evidence, concern or proposal."
                  aria-describedby="contribution-count"
                  className="resize-y rounded-lg border bg-background p-2 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                />
                <p
                  id="contribution-count"
                  className="text-right text-xs text-muted-foreground"
                >
                  {text.length.toLocaleString("en-GB")}/
                  {MAX_LENGTH.toLocaleString("en-GB")}
                </p>
              </div>
            </div>
            <Button
              type="submit"
              className="self-end"
              disabled={!text.trim() || submitting}
            >
              {submitting ? "Posting…" : "Post contribution"}
            </Button>
            {submitError && (
              <p role="alert" className="text-sm text-destructive">
                {submitError}
              </p>
            )}
          </form>
        )}

        <div
          role="group"
          aria-label="Filter contributions by type"
          className="grid grid-cols-5 gap-1 rounded-lg bg-muted p-1"
        >
          {(["all", ...CONTRIBUTION_TYPES] as const).map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "rounded-md px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
                filter === value && "bg-background text-foreground shadow-sm",
              )}
            >
              {value === "all" ? "All" : TYPE_LABELS[value]}
            </button>
          ))}
        </div>

        {visible.length === 0 ? (
          <p className="py-4 text-center text-muted-foreground">
            No contributions of this type yet.
          </p>
        ) : (
          <ul aria-label="Contributions" className="flex flex-col gap-3">
            {visible.map((contribution) => (
              <li key={contribution.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge className={TYPE_STYLES[contribution.type]}>
                    {TYPE_LABELS[contribution.type]}
                  </Badge>
                  <span className="font-medium">{contribution.author}</span>
                  <Badge variant="outline">{ROLE_LABELS[contribution.role]}</Badge>
                  <time
                    dateTime={contribution.createdAt}
                    className="ml-auto text-xs text-muted-foreground"
                  >
                    {formatRelative(contribution.createdAt)}
                  </time>
                </div>
                <p className="mt-2 whitespace-pre-wrap wrap-break-word">
                  {contribution.text}
                </p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
