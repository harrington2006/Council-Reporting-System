import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { searchProposals } from "../src/lib/data/proposals.ts";

afterEach(() => mock.restoreAll());

test("search sends the encoded keyword and returns matching proposals", async () => {
  const proposals = [{ proposal_id: 1, title: "More bike lanes" }];
  const request = mock.method(globalThis, "fetch", async () =>
    new Response(JSON.stringify(proposals)),
  );

  assert.deepEqual(await searchProposals("bike lanes & paths"), proposals);
  assert.equal(
    request.mock.calls[0].arguments[0],
    "/api/proposals/?keyword=bike+lanes+%26+paths",
  );
});

test("omitting the keyword requests all proposals", async () => {
  const proposals = [{ proposal_id: 1 }, { proposal_id: 2 }];
  const request = mock.method(globalThis, "fetch", async () =>
    new Response(JSON.stringify(proposals)),
  );

  assert.deepEqual(await searchProposals(), proposals);
  assert.equal(request.mock.calls[0].arguments[0], "/api/proposals/");
});

test("search reports an unsuccessful API response as an error", async () => {
  mock.method(globalThis, "fetch", async () => new Response("", { status: 500 }));

  await assert.rejects(searchProposals("bike"), /Could not search proposals/);
});
