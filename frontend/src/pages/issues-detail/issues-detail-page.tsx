import DiscussionCard from "./components/discussion-card";
import IssueDetailsCard from "./components/issue-details-card";
import IssueHeader from "./components/issue-header";
import {
  LinkedIssuesCard,
  LocationCard,
  StatusTimelineCard,
} from "./components/sidebar-cards";
import { MOCK_ISSUE } from "./mock-issue";

// UI only: every issue id shows the same mock issue until the API is wired in.
export default function IssuesDetailPage() {
  const issue = MOCK_ISSUE;

  return (
    <div className="flex flex-col gap-6">
      <IssueHeader issue={issue} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-6">
          <IssueDetailsCard issue={issue} />
          <DiscussionCard initial={issue.contributions} />
        </div>

        <aside className="flex flex-col gap-6" aria-label="Issue context">
          <LocationCard issue={issue} />
          <LinkedIssuesCard issue={issue} />
          <StatusTimelineCard issue={issue} />
        </aside>
      </div>
    </div>
  );
}
