import { Navigate, Route, Routes } from "react-router";
import RequireAuth from "@/auth/require-auth";
import {
  ADMIN_ONLY,
  MODERATOR_OR_ADMIN,
  MODERATOR_OR_OFFICER_OR_ADMIN,
  RESIDENT_OR_MODERATOR_OR_ADMIN,
  RESIDENT_ONLY,
} from "@/lib/constants/roles";
import AppLayout from "@/layout/app-layout";
import AdminUsersPage from "@/pages/admin-users/admin-users-page";
import AppealsPage from "@/pages/appeals/appeals-page";
import DuplicatesPage from "@/pages/duplicates/duplicates-page";
import InsightsPage from "@/pages/insights/insights-page";
import IssueDetailPage from "@/pages/issue-detail/issue-detail-page";
import IssuesDetailPage from "@/pages/issues-detail/issues-detail-page";
import IssuesPage from "@/pages/issues/issues-page";
import ModerationPage from "@/pages/moderation/moderation-page";
import NewIssuePage from "@/pages/new-issue/new-issue-page";
import NotFoundPage from "@/pages/not-found/not-found-page";
import ProposalsPage from "@/pages/proposals/proposals-page";
import RulesPage from "@/pages/rules/rules-page";
import SignInPage from "@/pages/auth-pages/sign-in/sign-in-page";
import SignUpPage from "@/pages/auth-pages/sign-up/sign-up-page";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<SignInPage />} />
      <Route path="/register" element={<SignUpPage />} />

      <Route element={<RequireAuth />}>
        <Route element={<AppLayout />}>
          <Route index element={<Navigate to="/issues" replace />} />
          <Route path="/issues" element={<IssuesPage />} />
          <Route path="/issues/:issueId" element={<IssueDetailPage />} />
          <Route path="/issues-detail/:issueId?" element={<IssuesDetailPage />} />
          <Route path="/insights" element={<InsightsPage />} />
          <Route path="/rules" element={<RulesPage />} />

          <Route element={<RequireAuth roles={RESIDENT_ONLY} />}>
            <Route path="/issues/new" element={<NewIssuePage />} />
            <Route path="/proposals" element={<ProposalsPage />} />
          </Route>
          <Route element={<RequireAuth roles={RESIDENT_OR_MODERATOR_OR_ADMIN} />}>
            <Route path="/appeals" element={<AppealsPage />} />
          </Route>
          <Route element={<RequireAuth roles={MODERATOR_OR_ADMIN} />}>
            <Route path="/moderation" element={<ModerationPage />} />
          </Route>
          <Route
            element={<RequireAuth roles={MODERATOR_OR_OFFICER_OR_ADMIN} />}
          >
            <Route path="/duplicates" element={<DuplicatesPage />} />
          </Route>
          <Route element={<RequireAuth roles={ADMIN_ONLY} />}>
            <Route path="/admin/users" element={<AdminUsersPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
