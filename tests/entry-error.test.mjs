import test from "node:test";
import assert from "node:assert/strict";
import { entryError } from "../src/entryError.ts";

test("missing profile RPC reports the migration, independently of the network", () => {
  assert.match(entryError({code:"PGRST202"}, "profile", false), /migrações.*PGRST202/);
});
test("auth, transport and permission errors have distinct feedback", () => {
  assert.match(entryError({status:401}, "session", false), /sessão expirou/);
  assert.match(entryError(new TypeError("Failed to fetch"), "profile", true), /reach Supabase/);
  assert.match(entryError({code:"42501"}, "profile", false), /perfil.*42501/);
});
