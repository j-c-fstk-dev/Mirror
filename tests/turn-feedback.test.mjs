import test from "node:test";
import assert from "node:assert/strict";
import { invocationCode, turnFeedback } from "../src/turnFeedback.ts";

test("distinguish absent deployment, missing secret and failed request", async () => {
  assert.equal(await invocationCode(new Response("Not found", {status:404})), "missing-function");
  assert.equal(await invocationCode(Response.json({error:"provider-unconfigured"},{status:503})), "provider-unconfigured");
  assert.equal(await invocationCode(), "network");
  assert.match(turnFeedback("missing-function",false),/Publique/);
});
