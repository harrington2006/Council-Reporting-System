import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../../auth/useAuth";
import type { Role } from "../../types";

export default function SignInPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [role, setRole] = useState<Role>("resident");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    login({ name: role[0].toUpperCase() + role.slice(1), role });
    const state = location.state as { from?: { pathname: string; search?: string; hash?: string } } | null;
    const destination = state?.from
      ? `${state.from.pathname}${state.from.search || ""}${state.from.hash || ""}`
      : "/issues";
    navigate(destination, { replace: true });
  };

  return (
    <main className="mx-auto max-w-sm px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Log in</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label>
          Demo role
          <select className="mt-1 block w-full border p-2" value={role} onChange={(event) => setRole(event.target.value as Role)}>
            <option value="resident">Resident</option>
            <option value="moderator">Moderator</option>
            <option value="officer">Officer</option>
            <option value="admin">Admin</option>
          </select>
        </label>
        <button type="submit" className="border px-4 py-2">Log in</button>
      </form>
      <p className="mt-4">No account? <Link to="/register">Register</Link></p>
    </main>
  );
}
