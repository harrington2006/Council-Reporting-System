import { createContext } from "react";
import type { Role } from "@/types";
import type { RegisterDetails } from "./auth-api";

export type AuthUser = { id: number; name: string; email: string; role: Role };

export type AuthContextValue = {
  user: AuthUser | null;
  // True while a saved token is being checked with the server on startup.
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (details: RegisterDetails) => Promise<void>;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
export const TOKEN_KEY = "civiclens-token";
