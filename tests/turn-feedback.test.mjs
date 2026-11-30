import test from "node:test";
import assert from "node:assert/strict";
import { invocationCode, turnFeedback } from "../src/turnFeedback.ts";

test("distinguish absent deployment, missing secret and failed request", async () => {
  assert.equal(await invocationCode(new Response("Not found", {status:404})), "missing-function");
  assert.equal(await invocationCode(Response.json({error:"provider-unconfigured"},{status:503})), "provider-unconfigured");
  assert.equal(await invocationCode(), "network");
  assert.match(turnFeedback("missing-function",false),/Publique/);
});

test("provider limits keep the vendor code and accept older deployments", async () => {
  for (const code of ["1302", "1305", "1113", "1310", "1315"]) {
    const issue = await invocationCode(Response.json({error:"provider-limit", providerCode: code}, {status:429}));
    assert.ok(turnFeedback(issue, false).includes(code));
  }
  assert.equal(await invocationCode(Response.json({error:"provider-limit"}, {status:503})), "provider-limit");
});

test("overload retries once after a pause; quota and network errors return immediately", async () => {
  const {retryOverload} = await import("../src/turnFeedback.ts");
  for (const [code, attempts] of [["provider-limit:1305", 2], ["provider-limit:1302", 1], ["network", 1]]) {
    let calls = 0, pauses = 0;
    await assert.rejects(retryOverload(async () => { calls++; throw Error(code); }, async () => { pauses++; }), {message:code});
    assert.equal(calls, attempts);
    assert.equal(pauses, attempts - 1);
  }
  let tries = 0;
  assert.equal(await retryOverload(async () => {
    if (++tries === 1) throw Error("provider-limit:1305");
    return "next question";
  }, async () => {}), "next question");
});
