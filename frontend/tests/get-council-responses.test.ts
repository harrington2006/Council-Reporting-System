import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { getCouncilResponses } from "../src/actions/council-responses.ts";

afterEach(() => mock.restoreAll());

const savedResponses = [
  {
    response_id: 7,
    issue_id: 12,
    response: "The pothole has been inspected.",
    responsible_organisation: "Highways Department",
    next_action: "Schedule a repair.",
    created_at: "2026-12-05 09:00:00.000",
  },
];

test("load returns the saved responses for the selected issue", async () => {
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(savedResponses), { status: 200 }),
  );

  assert.deepEqual(await getCouncilResponses("12"), savedResponses);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/issues/12/responses");
  assert.equal(options?.signal, undefined);
});

test("loading can be cancelled when the issue page is left", async () => {
  const controller = new AbortController();
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(savedResponses), { status: 200 }),
  );

  await getCouncilResponses("12", controller.signal);

  assert.equal(request.mock.calls[0].arguments[1].signal, controller.signal);
});

test("load reports an error when responses cannot be retrieved", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 404 }),
  );

  await assert.rejects(
    getCouncilResponses("12"),
    /Could not load responses for this issue/,
  );
});
