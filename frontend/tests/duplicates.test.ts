import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import {
  flagDuplicate,
  getDuplicateFlags,
  reviewDuplicate,
} from "../src/actions/duplicates.ts";

const saved = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
} as Storage;

afterEach(() => {
  mock.restoreAll();
  saved.clear();
});

test("flagDuplicate sends both issues and the reason with the user's token", async () => {
  saved.set("civiclens-token", "resident-token");
  const request = mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ flag_id: 4, status: "pending" }), {
        status: 201,
      }),
  );

  assert.deepEqual(await flagDuplicate(9, 2, "Same pothole"), {
    flag_id: 4,
    status: "pending",
  });
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/duplicates/");
  assert.equal(options.method, "POST");
  assert.equal(options.headers.Authorization, "Bearer resident-token");
  assert.deepEqual(JSON.parse(options.body), {
    issue_id: 9,
    duplicate_of: 2,
    reason: "Same pothole",
  });
});

test("flagDuplicate explains when the pair is already flagged", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "This has already been done." }), {
        status: 409,
      }),
  );

  await assert.rejects(
    flagDuplicate(9, 2, "Same pothole"),
    /already been flagged as duplicates/,
  );
});

test("flagDuplicate shows the server's message for other errors", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "Issue not found." }), {
        status: 404,
      }),
  );

  await assert.rejects(flagDuplicate(9, 999, "Same"), /Issue not found/);
});

test("getDuplicateFlags loads the review queue with the moderator token", async () => {
  saved.set("civiclens-token", "moderator-token");
  const flags = [{ flag_id: 4, issue_id: 9, duplicate_of: 2 }];
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(flags), { status: 200 }),
  );

  assert.deepEqual(await getDuplicateFlags(), flags);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/duplicates/");
  assert.equal(options.headers.Authorization, "Bearer moderator-token");
});

test("reviewDuplicate sends the outcome for the chosen flag", async () => {
  const request = mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ flag_id: 4, status: "confirmed" }), {
        status: 200,
      }),
  );

  await reviewDuplicate(4, "confirmed");

  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/duplicates/4");
  assert.equal(options.method, "PATCH");
  assert.deepEqual(JSON.parse(options.body), { outcome: "confirmed" });
});

test("reviewDuplicate reports when the server refuses", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "Your account cannot do this." }), {
        status: 403,
      }),
  );

  await assert.rejects(reviewDuplicate(4, "rejected"), /cannot do this/);
});
