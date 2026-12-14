import { apiUrl } from "@/lib/api-url";
import type { Role } from "@/types";

// A user as the backend returns it (never includes the password).
export type ApiUser = {
  user_id: number;
  first_name: string;
  surname: string;
  email: string;
  account_type: Role;
};

export type RegisterDetails = {
  first_name: string;
  surname: string;
  email: string;
  password: string;
};

// Where the login token is kept in the browser.
export const TOKEN_KEY = "civiclens-token";

const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

// Add to any request that needs the user to be logged in.
export function authHeaders(): Record<string, string> {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? bearer(token) : {};
}

// fetch() only throws when the server can't be reached; HTTP errors are checked below.
async function send(url: string, options: RequestInit = {}) {
  try {
    return await fetch(apiUrl(url), options);
  } catch {
    throw new Error("Could not reach the server. Try again.");
  }
}

// FastAPI puts its message in "detail". Validation errors (422) send a list instead.
async function errorFrom(
  response: Response,
  fallback: string,
  validationMessages?: Readonly<Record<string, string>>,
) {
  const body = await response.json().catch(() => null);
  const detail = body?.detail;
  if (typeof detail === "string") return new Error(detail);

  if (response.status === 422 && validationMessages && Array.isArray(detail)) {
    const field = detail[0]?.loc?.[1];
    if (typeof field === "string" && Object.hasOwn(validationMessages, field)) {
      return new Error(validationMessages[field]);
    }
  }

  return new Error(fallback);
}

function postJson(url: string, body: unknown) {
  return send(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<{ token: string; user: ApiUser }> {
  const response = await postJson("/api/auth/login", { email, password });
  if (!response.ok) throw await errorFrom(response, "Could not sign you in.");
  return response.json();
}

export async function registerRequest(
  details: RegisterDetails,
): Promise<ApiUser> {
  const response = await postJson("/api/auth/register", details);
  if (!response.ok) {
    throw await errorFrom(response, "Could not create your account.", {
      first_name: "Enter your first name.",
      surname: "Enter your surname.",
      email:
        "Enter a valid email address, such as name@example.com. " +
        "For demo accounts, use Demo Access on the sign-in page.",
      password: "Use at least 8 characters.",
    });
  }
  return response.json();
}

// null means the token is missing, expired or logged out.
export async function fetchMe(token: string): Promise<ApiUser | null> {
  const response = await send("/api/users/me", { headers: bearer(token) });
  if (response.status === 401) return null;
  if (!response.ok) throw await errorFrom(response, "Could not load your account.");
  return response.json();
}

export async function logoutRequest(token: string): Promise<void> {
  await send("/api/auth/logout", { method: "POST", headers: bearer(token) });
}
