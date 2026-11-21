import { createContext } from "react";
import type { Role } from "../types";

export type AuthUser = { name: string; role: Role };

export type AuthContextValue = {
  user: AuthUser | null;
  login: (user: AuthUser) => void;
  logout: () => void;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
export const STORAGE_KEY = "civiclens-demo-user";
