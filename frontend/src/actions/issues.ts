import { apiUrl } from "@/lib/api-url";
import { authHeaders } from "../auth/auth-api.ts";
import type { IssueStatus } from "@/types";
import type { ReportIssueFormValues } from "@/lib/validations/report-issue";

export type StatusUpdate = {
  issue_id: number;
  status: IssueStatus;
};

export async function updateIssueStatus(
  issueId: string,
  status: IssueStatus,
): Promise<StatusUpdate> {
  const response = await fetch(apiUrl(`/api/issues/${issueId}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error("Could not update the status. Please try again.");
  }

  return response.json();
}

// The report fields go as JSON; the optional photo is uploaded separately.
export type IssueReportInput = Omit<ReportIssueFormValues, "photo">;

export type ReportedIssue = IssueReportInput & {
  issue_id: number;
  user_id: number;
  status: IssueStatus;
  photo_path: string | null;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
};

async function errorMessage(response: Response, fallback: string) {
  const body: { detail?: unknown } | null = await response
    .json()
    .catch(() => null);
  return typeof body?.detail === "string" ? body.detail : fallback;
}

export async function reportIssue(
  report: IssueReportInput,
): Promise<ReportedIssue> {
  const response = await fetch(apiUrl("/api/issues/"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(report),
  });

  if (!response.ok) {
    throw new Error(
      await errorMessage(
        response,
        "We could not submit your report. Please check the form and try again.",
      ),
    );
  }

  return response.json();
}

export async function uploadIssuePhoto(
  issueId: number,
  photo: File,
): Promise<ReportedIssue> {
  const body = new FormData();
  body.append("photo", photo);

  const response = await fetch(apiUrl(`/api/issues/${issueId}/photo`), {
    method: "POST",
    headers: authHeaders(),
    body,
  });

  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not upload the photo."),
    );
  }

  return response.json();
}
