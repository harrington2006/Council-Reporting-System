import type { IssueCategory, IssueStatus, Role } from "@/types";

// Placeholder data for the issues-detail page until it is wired to the API.

export const CONTRIBUTION_TYPES = [
  "proposal",
  "question",
  "evidence",
  "concern",
] as const;

export type ContributionType = (typeof CONTRIBUTION_TYPES)[number];

export type Contribution = {
  id: number;
  type: ContributionType;
  author: string;
  role: Role;
  text: string;
  createdAt: string; // ISO timestamp
};

export type LinkedIssue = {
  id: number;
  title: string;
  state: "confirmed" | "possible";
  note: string;
};

export type TimelineEvent = {
  id: number;
  kind: "reported" | "duplicate_flagged" | "duplicate_confirmed" | "status";
  title: string;
  actor: string;
  role: Role;
  note?: string;
  createdAt: string; // ISO timestamp
};

export type IssueDetail = {
  id: number;
  title: string;
  area: string;
  category: IssueCategory;
  status: IssueStatus;
  reportedBy: string;
  createdAt: string;
  description: string;
  whatWouldHelp: string;
  locationLabel: string;
  latitude: number;
  longitude: number;
  photos: { id: number; caption: string }[];
  votes: number;
  hasVoted: boolean;
  votesLeft: number;
  voteAllowance: number;
  linkedIssues: LinkedIssue[];
  timeline: TimelineEvent[];
  contributions: Contribution[];
};

const hoursAgo = (hours: number) =>
  new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

export const MOCK_ISSUE: IssueDetail = {
  id: 1,
  title: "Large pothole on Mill Road",
  area: "Millbrook · Community",
  category: "pothole",
  status: "reported",
  reportedBy: "Sam Resident",
  createdAt: "2026-12-06T02:17:00Z",
  description:
    "A large, deep pothole has formed outside number 42. Cars swerve to avoid it and cyclists are forced into the traffic lane. It is growing after each spell of rain.",
  whatWouldHelp:
    "Please repair the pothole and check the road surface nearby for any further damage.",
  locationLabel: "Outside number 42, near the post box",
  latitude: 52.198,
  longitude: 0.117,
  photos: [
    { id: 1, caption: "Pothole from the pavement" },
    { id: 2, caption: "Close-up of the broken road edge" },
  ],
  votes: 2,
  hasVoted: false,
  votesLeft: 3,
  voteAllowance: 5,
  linkedIssues: [
    {
      id: 7,
      title: "Pothole outside the library",
      state: "confirmed",
      note: "Confirmed as the same stretch of road by a council officer.",
    },
  ],
  timeline: [
    {
      id: 3,
      kind: "duplicate_confirmed",
      title: "Duplicate relationship confirmed",
      actor: "Jo Officer",
      role: "council_officer",
      note: "These reports describe the same stretch of road.",
      createdAt: "2026-11-28T02:17:00Z",
    },
    {
      id: 1,
      kind: "reported",
      title: "Issue reported",
      actor: "Sam Resident",
      role: "resident",
      note: "Outside number 42, near the post box",
      createdAt: "2026-12-06T02:17:00Z",
    },
    {
      id: 2,
      kind: "duplicate_flagged",
      title: "Possible duplicate flagged",
      actor: "Alex Resident",
      role: "resident",
      note: "Possible match with Pothole at the High Street junction. Both reports mention the same junction; this one may be a few metres further along.",
      createdAt: "2026-12-06T02:17:00Z",
    },
  ],
  contributions: [
    {
      id: 2,
      type: "question",
      author: "Alex Resident",
      role: "resident",
      text: "Has anyone noticed whether the damage is worse after heavy rain? It may help the highways team find the cause.",
      createdAt: hoursAgo(15),
    },
    {
      id: 1,
      type: "proposal",
      author: "Alex Resident",
      role: "resident",
      text: "Could the repair team also check the drain nearby? Standing water seems to collect along this stretch.",
      createdAt: hoursAgo(22),
    },
  ],
};
