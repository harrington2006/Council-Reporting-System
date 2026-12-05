import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AuthContext, type AuthContextValue } from "@/auth/auth-context";
import type { Role } from "@/types";
import CouncilResponseForm from "@/pages/issue-detail/components/council-response-form";

function renderForRole(role: Role) {
  const auth: AuthContextValue = {
    user: { id: 1, name: "Jo Officer", email: "jo@example.com", role },
    isLoading: false,
    login: async () => {},
    register: async () => {},
    logout: () => {},
  };

  return renderToStaticMarkup(
    <AuthContext.Provider value={auth}>
      <CouncilResponseForm onSubmit={() => {}} />
    </AuthContext.Provider>,
  );
}

describe("CouncilResponseForm", () => {
  it("shows all response fields to a council officer", () => {
    const markup = renderForRole("council_officer");

    expect(markup).toContain("Record council response");
    expect(markup).toContain('name="response"');
    expect(markup).toContain('name="responsible_organisation"');
    expect(markup).toContain('name="next_action"');
    expect(markup.match(/required=""/g)).toHaveLength(3);
    expect(markup).toContain("Save response");
  });

  it("does not show the form to a resident", () => {
    expect(renderForRole("resident")).toBe("");
  });
});
