import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { getAppeals, reviewAppeal } from "../src/actions/appeals.ts";

const saved = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
} as Storage;

afterEach(() => {
  mock.restoreAll();
  saved.clear();
});

test("getAppeals loads appeals with the moderator token", async () => {
  saved.set("civiclens-token", "moderator-token");
  const appeals = [{ appeal_id: 3, decision_id: 5, status: "pending" }];
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(appeals), { status: 200 }),
  );

  assert.deepEqual(await getAppeals(), appeals);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/moderation/appeals");
  assert.equal(options.headers.Authorization, "Bearer moderator-token");
});

test("reviewAppeal sends the outcome and note for the chosen appeal", async () => {
  saved.set("civiclens-token", "admin-token");
  const request = mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ appeal_id: 7, status: "accepted" }), {
        status: 200,
      }),
  );

  assert.deepEqual(await reviewAppeal(7, "accepted", "Wording is fine."), {
    appeal_id: 7,
    status: "accepted",
  });
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/moderation/appeals/7");
  assert.equal(options.method, "PATCH");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.equal(options.headers.Authorization, "Bearer admin-token");
  assert.deepEqual(JSON.parse(options.body), {
    outcome: "accepted",
    note: "Wording is fine.",
  });
});

test("reviewAppeal shows the server's reason when the review is refused", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "Your account cannot do this." }), {
        status: 403,
      }),
  );

  await assert.rejects(reviewAppeal(7, "rejected", "Rule applies."), {
    message: "Your account cannot do this.",
  });
});
