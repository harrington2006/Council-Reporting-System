import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { submitCouncilResponse } from "../src/actions/council-responses.ts";

const saved = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
} as Storage;

afterEach(() => {
  mock.restoreAll();
  saved.clear();
});

const responseDetails = {
  response: "The pothole has been inspected.",
  responsible_organisation: "Highways Department",
  next_action: "Schedule a repair.",
};

test("submit saves a council response for the selected issue", async () => {
  const savedResponse = {
    response_id: 7,
    issue_id: 12,
    user_id: 4,
    ...responseDetails,
    created_at: "2026-12-05 09:00:00.000",
  };
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(savedResponse), { status: 201 }),
  );

  assert.deepEqual(
    await submitCouncilResponse("12", responseDetails),
    savedResponse,
  );
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/issues/12/responses");
  assert.equal(options.method, "POST");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(options.body), responseDetails);
});

test("submit sends the signed-in council officer token", async () => {
  saved.set("civiclens-token", "officer-token");
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify({}), { status: 201 }),
  );

  await submitCouncilResponse("12", responseDetails);

  const [, options] = request.mock.calls[0].arguments;
  assert.equal(options.headers.Authorization, "Bearer officer-token");
});

test("submit reports when the server rejects a response", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 422 }),
  );

  await assert.rejects(
    submitCouncilResponse("12", responseDetails),
    /Could not save the response/,
  );
});
