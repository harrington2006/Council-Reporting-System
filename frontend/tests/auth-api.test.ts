import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import {
  fetchMe,
  loginRequest,
  logoutRequest,
  registerRequest,
} from "../src/auth/auth-api.ts";

afterEach(() => mock.restoreAll());

const apiUser = {
  user_id: 4,
  first_name: "Jo",
  surname: "Officer",
  email: "jo@civiclens.local",
  account_type: "council_officer",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status });

test("login posts the credentials and returns the token and user", async () => {
  const request = mock.method(globalThis, "fetch", async () =>
    json({ token: "abc", user: apiUser }),
  );

  const result = await loginRequest("jo@civiclens.local", "civiclens-demo");

  assert.deepEqual(result, { token: "abc", user: apiUser });
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/auth/login");
  assert.equal(options.method, "POST");
  assert.deepEqual(JSON.parse(options.body), {
    email: "jo@civiclens.local",
    password: "civiclens-demo",
  });
});

test("login shows the API's message when the details are wrong", async () => {
  mock.method(globalThis, "fetch", async () =>
    json({ detail: "Wrong email or password." }, 401),
  );

  await assert.rejects(loginRequest("jo@civiclens.local", "nope"), {
    message: "Wrong email or password.",
  });
});

test("login explains when the server cannot be reached", async () => {
  mock.method(globalThis, "fetch", async () => {
    throw new TypeError("Failed to fetch");
  });

  await assert.rejects(loginRequest("jo@civiclens.local", "x"), {
    message: "Could not reach the server. Try again.",
  });
});

test("register posts the new account and returns the user", async () => {
  const details = {
    first_name: "Amira",
    surname: "Khan",
    email: "amira@example.com",
    password: "correct-horse",
  };
  const request = mock.method(globalThis, "fetch", async () =>
    json({ ...apiUser, account_type: "resident" }, 201),
  );

  await registerRequest(details);

  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/auth/register");
  assert.equal(options.method, "POST");
  assert.deepEqual(JSON.parse(options.body), details);
});

test("register shows the API's message for a used email", async () => {
  mock.method(globalThis, "fetch", async () =>
    json({ detail: "An account with this email already exists." }, 409),
  );

  await assert.rejects(
    registerRequest({
      first_name: "A",
      surname: "K",
      email: "a@example.com",
      password: "12345678",
    }),
    { message: "An account with this email already exists." },
  );
});

test("register explains when the server rejects an email address", async () => {
  mock.method(globalThis, "fetch", async () =>
    json({ detail: [{ loc: ["body", "email"], msg: "Reserved domain" }] }, 422),
  );

  await assert.rejects(
    registerRequest({
      first_name: "Amira",
      surname: "Khan",
      email: "amira@civiclens.local",
      password: "correct-horse",
    }),
    {
      message:
        "Enter a valid email address, such as name@example.com. " +
        "For demo accounts, use Demo Access on the sign-in page.",
    },
  );
});

test("current user is fetched with the Bearer token", async () => {
  const request = mock.method(globalThis, "fetch", async () => json(apiUser));

  assert.deepEqual(await fetchMe("abc"), apiUser);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/users/me");
  assert.equal(options.headers.Authorization, "Bearer abc");
});

test("current user is null when the token is no longer valid", async () => {
  mock.method(globalThis, "fetch", async () =>
    json({ detail: "Log in to continue." }, 401),
  );

  assert.equal(await fetchMe("old-token"), null);
});

test("logout sends the token so the server can end the session", async () => {
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(null, { status: 204 }),
  );

  await logoutRequest("abc");

  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/auth/logout");
  assert.equal(options.method, "POST");
  assert.equal(options.headers.Authorization, "Bearer abc");
});
