import { Navigate, Outlet, useLocation } from "react-router";
import type { Role } from "@/types";
import ForbiddenPage from "@/pages/forbidden/forbidden-page";
import { useAuth } from "@/auth/use-auth";

export default function RequireAuth({ roles }: { roles?: readonly Role[] }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  // if roles are provided, check if the user has any of the required roles
  if (roles && !roles.includes(user.role)) {
    return <ForbiddenPage />;
  }

  return <Outlet />;
}
