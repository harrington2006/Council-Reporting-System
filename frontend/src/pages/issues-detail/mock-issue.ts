import type { IssueCategory, IssueStatus, Role } from "@/types";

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
  kind:
    | "reported"
    | "duplicate_flagged"
    | "duplicate_confirmed"
    | "status"
    | ContributionType;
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
  latitude?: number;
  longitude?: number;
  photos: { id: number; caption: string; url?: string }[];
  votes: number;
  hasVoted: boolean;
  linkedIssues: LinkedIssue[];
  timeline: TimelineEvent[];
  contributions: Contribution[];
};
