import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue } from "@/auth/auth-context";
import type { Role } from "@/types";
import StatusControl from "@/pages/issues-detail/components/status-control";

function renderForRole(role: Role) {
  const auth: AuthContextValue = {
    user: { id: 1, name: "Test User", email: "test@example.com", role },
    isLoading: false,
    login: async () => {},
    register: async () => {},
    logout: () => {},
  };

  return renderToStaticMarkup(
    <AuthContext.Provider value={auth}>
      <StatusControl issueId="8" status="in_progress" onUpdated={() => {}} />
    </AuthContext.Provider>,
  );
}

describe("StatusControl", () => {
  it("lets a council officer choose any status, starting from the current one", () => {
    const markup = renderForRole("council_officer");

    expect(markup).toContain('name="status"');
    for (const label of ["Reported", "Acknowledged", "In progress", "Resolved", "Closed"]) {
      expect(markup).toContain(`>${label}</option>`);
    }
    expect(markup).toMatch(/<option value="in_progress" selected="">/);
    expect(markup).toContain("Update status");
  });

  it("is not shown to a resident", () => {
    expect(renderForRole("resident")).toBe("");
  });
});
