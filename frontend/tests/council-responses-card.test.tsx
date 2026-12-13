import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import type { CouncilResponseRecord } from "@/actions/council-responses";
import { AuthContext, type AuthContextValue } from "@/auth/auth-context";
import type { Role } from "@/types";
import CouncilResponsesCard from "@/pages/issues-detail/components/council-responses-card";

const saved: CouncilResponseRecord = {
  response_id: 1,
  issue_id: 7,
  response: "We have logged the fault with our lighting contractor.",
  responsible_organisation: "Highways - Street Lighting",
  next_action: "Contractor visit within 5 working days",
  created_at: "2026-12-13 10:00:00",
};

function renderForRole(role: Role, responses: CouncilResponseRecord[]) {
  const auth: AuthContextValue = {
    user: { id: 1, name: "Test User", email: "test@example.com", role },
    isLoading: false,
    login: async () => {},
    register: async () => {},
    logout: () => {},
  };

  return renderToStaticMarkup(
    <AuthContext.Provider value={auth}>
      <CouncilResponsesCard initial={responses} issueId="7" />
    </AuthContext.Provider>,
  );
}

describe("CouncilResponsesCard", () => {
  it("shows a saved response, its organisation and next action to a resident", () => {
    const markup = renderForRole("resident", [saved]);

    expect(markup).toContain("Council responses");
    expect(markup).toContain(saved.response);
    expect(markup).toContain(saved.responsible_organisation);
    expect(markup).toContain(saved.next_action);
    expect(markup).not.toContain("Record council response");
  });

  it("says when no response has been recorded yet", () => {
    expect(renderForRole("resident", [])).toContain(
      "No council responses have been recorded for this issue yet.",
    );
  });

  it("shows the response form to a council officer", () => {
    const markup = renderForRole("council_officer", [saved]);

    expect(markup).toContain(saved.response);
    expect(markup).toContain("Record council response");
    expect(markup).toContain("Save response");
  });
});
