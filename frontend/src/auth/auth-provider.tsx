import { useEffect, useState, type ReactNode } from "react";
import { AuthContext, type AuthUser } from "./auth-context";
import {
  TOKEN_KEY,
  fetchMe,
  loginRequest,
  logoutRequest,
  registerRequest,
  type ApiUser,
  type RegisterDetails,
} from "./auth-api";

function toAuthUser(user: ApiUser): AuthUser {
  return {
    id: user.user_id,
    name: `${user.first_name} ${user.surname}`,
    email: user.email,
    role: user.account_type,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  // Only a saved token needs checking; without one we already know nobody is logged in.
  const [isLoading, setIsLoading] = useState(
    () => !!localStorage.getItem(TOKEN_KEY),
  );

  // On startup, ask the server who the saved token belongs to. The role always
  // comes from the server, so editing browser storage cannot change it.
  useEffect(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return;

    let cancelled = false;
    fetchMe(token)
      .then((me) => {
        if (cancelled) return;
        if (me) setUser(toAuthUser(me));
        else localStorage.removeItem(TOKEN_KEY); // expired or logged out elsewhere
      })
      .catch(() => {}) // server unreachable: stay logged out, keep the token for next time
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function login(email: string, password: string) {
    const { token, user: me } = await loginRequest(email, password);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(toAuthUser(me));
  }

  async function register(details: RegisterDetails) {
    await registerRequest(details);
    await login(details.email, details.password);
  }

  function logout() {
    const token = localStorage.getItem(TOKEN_KEY);
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    // Ending the session on the server can finish in the background.
    if (token) logoutRequest(token).catch(() => {});
  }

  return (
    <AuthContext value={{ user, isLoading, login, register, logout }}>
      {children}
    </AuthContext>
  );
}
