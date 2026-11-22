import { NavLink, useNavigate } from "react-router";
import { useAuth } from "./auth/useAuth";
import {
  ADMIN_ONLY,
  MODERATOR_OR_ADMIN,
  MODERATOR_OR_OFFICER_OR_ADMIN,
  RESIDENT_OR_ADMIN,
  RESIDENT_ONLY,
} from "./auth/roleAccess";
import type { Role } from "./types";

function canSee(role: Role, allowed: readonly Role[]) {
  return allowed.includes(role);
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  if (!user) return null;

  return (
    <nav className="flex flex-wrap items-center gap-4 border-b px-6 py-4">
      <NavLink to="/issues" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Issues</NavLink>
      {canSee(user.role, RESIDENT_ONLY) && (
        <NavLink to="/issues/new" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Report an issue</NavLink>
      )}
      {canSee(user.role, RESIDENT_ONLY) && (
        <NavLink to="/proposals" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Submit a proposal</NavLink>
      )}
      <NavLink to="/insights" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Insights</NavLink>
      <NavLink to="/rules" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Rules</NavLink>
      <NavLink to="/decisions" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Decisions</NavLink>
      {canSee(user.role, MODERATOR_OR_ADMIN) && (
        <NavLink to="/moderation" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Moderation</NavLink>
      )}
      {canSee(user.role, MODERATOR_OR_OFFICER_OR_ADMIN) && (
        <NavLink to="/duplicates" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Duplicates</NavLink>
      )}
      {canSee(user.role, RESIDENT_OR_ADMIN) && (
        <NavLink to="/appeals" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>
          {user.role === "resident" ? "My appeals" : "Appeals"}
        </NavLink>
      )}
      {canSee(user.role, ADMIN_ONLY) && (
        <NavLink to="/admin/users" className={({ isActive }) => isActive ? "font-semibold underline" : ""}>Admin</NavLink>
      )}
      <button
        type="button"
        onClick={() => {
          logout();
          navigate("/login", { replace: true });
        }}
        className="ml-auto"
      >
        Log out
      </button>
    </nav>
  );
}

