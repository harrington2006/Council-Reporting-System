import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { apiUrl } from "@/lib/api-url";
import {
  getCouncilResponses,
  type CouncilResponseRecord,
} from "@/actions/council-responses";
import { authHeaders } from "@/auth/auth-api";
import CouncilResponsesCard from "./components/council-responses-card";
import DiscussionCard from "./components/discussion-card";
import IssueDetailsCard from "./components/issue-details-card";
import IssueHeader from "./components/issue-header";
import StatusControl from "./components/status-control";
import { formatStatusChange } from "./format";
import {
  LinkedIssuesCard,
  LocationCard,
  StatusTimelineCard,
} from "./components/sidebar-cards";
import {
  type Contribution,
  type ContributionType,
  type IssueDetail,
  type LinkedIssue,
  type TimelineEvent,
} from "./mock-issue";

type ApiIssue = {
  issue_id: number;
  category: IssueDetail["category"];
  description: string;
  desired_outcome: string | null;
  street_name: string;
  postcode: string;
  photo_path: string | null;
  latitude: number | null;
  longitude: number | null;
  status: IssueDetail["status"];
  created_at: string;
  reported_by: string;
  votes: number;
  has_voted: boolean;
  linked_issues: {
    issue_id: number;
    street_name: string;
    status: "pending" | "confirmed";
    reason: string;
  }[];
  timeline: {
    seq: number;
    time: string;
    type: "status" | "duplicate_flagged" | "duplicate_confirmed" | ContributionType;
    detail: string;
    actor: string;
    role: Contribution["role"];
  }[];
};

type ApiComment = {
  post_id: number;
  post_type: ContributionType;
  text: string;
  created_at: string;
  author: string;
  account_type: Contribution["role"];
};

function toIsoDate(value: string) {
  return value.includes("T") ? value : value.replace(" ", "T");
}

export default function IssuesDetailPage() {
  const { issueId } = useParams();
  // Checked before loading, so the effect below only has to deal with real requests.
  if (!issueId || !/^[1-9]\d*$/.test(issueId)) {
    return <p role="alert">Issue not found.</p>;
  }
  return <IssueDetailForId key={issueId} issueId={issueId} />;
}

function IssueDetailForId({ issueId }: { issueId: string }) {
  const [issue, setIssue] = useState<IssueDetail | null>(null);
  const [contributions, setContributions] = useState<Contribution[] | null>(null);
  const [responses, setResponses] = useState<CouncilResponseRecord[] | null>(null);
  const [error, setError] = useState("");
  // Bumped after a status change so the issue and its timeline are reloaded.
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadIssue() {
      try {
        const [issueResponse, commentsResponse] = await Promise.all([
          fetch(apiUrl(`/api/issues/${issueId}`), {
            signal: controller.signal,
            headers: authHeaders(),
          }),
          fetch(apiUrl(`/api/issues/${issueId}/comments`), {
            signal: controller.signal,
          }),
        ]);

        if (issueResponse.status === 404 || commentsResponse.status === 404) {
          setError("Issue not found.");
          return;
        }
        if (!issueResponse.ok) throw new Error("Could not load this issue.");
        if (!commentsResponse.ok) {
          throw new Error("Could not load the discussion for this issue.");
        }

        const apiIssue: ApiIssue = await issueResponse.json();
        const comments: ApiComment[] = await commentsResponse.json();
        const councilResponses = await getCouncilResponses(
          issueId,
          controller.signal,
        );

        const timeline: TimelineEvent[] = apiIssue.timeline.map((event) => {
          const createdAt = toIsoDate(event.time);
          if (
            event.type === "duplicate_flagged" ||
            event.type === "duplicate_confirmed"
          ) {
            return {
              id: event.seq,
              kind: event.type,
              title:
                event.type === "duplicate_flagged"
                  ? "Possible duplicate flagged"
                  : "Duplicate confirmed",
              actor: event.actor,
              role: event.role,
              note: event.detail,
              createdAt,
            };
          }
          if (event.type === "status") {
            const reported = event.detail === "reported";
            return {
              id: event.seq,
              kind: reported ? "reported" : "status",
              title: reported ? "Issue reported" : "Status updated",
              actor: event.actor,
              role: event.role,
              note: reported ? undefined : formatStatusChange(event.detail),
              createdAt,
            };
          }
          return {
            id: event.seq,
            kind: event.type,
            title: `${event.type[0].toUpperCase()}${event.type.slice(1)} added`,
            actor: event.actor,
            role: event.role,
            note: event.detail,
            createdAt,
          };
        });

        setIssue({
          id: apiIssue.issue_id,
          title: apiIssue.street_name,
          area: `${apiIssue.postcode} · Community`,
          category: apiIssue.category,
          status: apiIssue.status,
          reportedBy: apiIssue.reported_by,
          createdAt: toIsoDate(apiIssue.created_at),
          description: apiIssue.description,
          whatWouldHelp:
            apiIssue.desired_outcome || "No desired outcome was provided.",
          locationLabel: `${apiIssue.street_name}, ${apiIssue.postcode}`,
          latitude: apiIssue.latitude ?? undefined,
          longitude: apiIssue.longitude ?? undefined,
          photos: apiIssue.photo_path
            ? [
                {
                  id: apiIssue.issue_id,
                  caption: "Photo submitted with this report",
                  url: apiIssue.photo_path.startsWith("http")
                    ? apiIssue.photo_path
                    : apiUrl(`/${apiIssue.photo_path.replace(/^\/+/, "")}`),
                },
              ]
            : [],
          votes: apiIssue.votes,
          hasVoted: apiIssue.has_voted,
          linkedIssues: apiIssue.linked_issues.map((link): LinkedIssue => ({
            id: link.issue_id,
            title: `Issue #${link.issue_id} · ${link.street_name}`,
            state: link.status === "confirmed" ? "confirmed" : "possible",
            note: link.reason,
          })),
          timeline,
          contributions: [],
        });
        setContributions(
          comments.map((comment) => ({
            id: comment.post_id,
            type: comment.post_type,
            author: comment.author,
            role: comment.account_type,
            text: comment.text,
            createdAt: toIsoDate(comment.created_at),
          })),
        );
        setResponses(councilResponses);
      } catch (caught) {
        if (!controller.signal.aborted) {
          setError(
            caught instanceof Error
              ? caught.message
              : "Could not load this issue.",
          );
        }
      }
    }

    void loadIssue();
    return () => controller.abort();
  }, [issueId, version]);

  if (error) return <p role="alert">{error}</p>;
  if (!issue || !contributions || !responses) return <p role="status">Loading issue…</p>;

  return (
    <div className="flex flex-col gap-6">
      <IssueHeader
        issue={issue}
        issueId={issueId}
        onDuplicateFlagged={() => setVersion((current) => current + 1)}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-6">
          <IssueDetailsCard issue={issue} />
          <CouncilResponsesCard initial={responses} issueId={issueId} />
          <DiscussionCard
            initial={contributions}
            issueId={issueId}
          />
        </div>

        <aside className="flex flex-col gap-6" aria-label="Issue context">
          <LocationCard issue={issue} />
          <LinkedIssuesCard issue={issue} />
          <StatusControl
            key={issue.status}
            issueId={issueId}
            status={issue.status}
            onUpdated={() => setVersion((current) => current + 1)}
          />
          <StatusTimelineCard issue={issue} />
        </aside>
      </div>
    </div>
  );
}
