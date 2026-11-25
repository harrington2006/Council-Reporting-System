import { useState, type ReactNode } from "react";
import { AuthContext, STORAGE_KEY, type AuthUser } from "./auth-context";

// Runs once on first render. Bad stored data means "logged out", not a crash.
function readStoredUser(): AuthUser | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(readStoredUser);

  function login(nextUser: AuthUser) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextUser));
    setUser(nextUser);
  }

  /*
  const login = async (email: string, password: string) => {
    TODO: POST /auth/login via src/api, then store the JWT
    TODO: GET /me with the token to get { name, role }; never trust a stored role
    TODO: setUser from the /me response, not from localStorage
  };
  */
  function logout() {
    // TODO: clear the token as well as the user
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
  }

  // TODO: on startup, validate the stored token with /me, and bring back isLoading

  return <AuthContext value={{ user, login, logout }}>{children}</AuthContext>;
}
