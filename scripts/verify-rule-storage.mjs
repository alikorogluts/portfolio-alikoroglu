// Explicit database integration test. Nothing in this transaction may be committed.
import pg from "pg";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  encodePolicy,
  decodePolicy,
  defaults,
  routeQuestion,
} from "../lib/ai/routing.ts";
if (!process.env.DATABASE_URL) throw Error("Database configuration required");
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 8000,
});
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query("SET LOCAL lock_timeout='2s'");
  await client.query("SAVEPOINT test_rules");
  const before = (
    await client.query(
      'SELECT revision, rules FROM "AssistantOptions" WHERE id=1 FOR UPDATE',
    )
  ).rows[0];
  const revision = before?.revision ?? 0;
  const trigger = "portfolio storage check " + randomUUID();
  const rules = encodePolicy({
    ...defaults,
    routes: [
      { trigger, match: "exact", action: "reply", value: "Storage verified" },
    ],
  });
  const result =
    revision === 0
      ? await client.query(
          'INSERT INTO "AssistantOptions" (id,revision,daily,rpm,visitor,rules) VALUES (1,1,1,1,1,$1) ON CONFLICT (id) DO UPDATE SET revision=1,rules=EXCLUDED.rules WHERE "AssistantOptions".revision=0',
          [rules],
        )
      : await client.query(
          'UPDATE "AssistantOptions" SET rules=$1, revision=revision+1 WHERE id=1 AND revision=$2',
          [rules, revision],
        );
  assert.equal(result.rowCount, 1);
  const read = async () =>
    (
      await client.query(
        'SELECT revision,rules FROM "AssistantOptions" WHERE id=1',
      )
    ).rows[0];
  const updated = await read();
  assert.equal(updated.revision, revision + 1);
  assert.equal(
    routeQuestion(decodePolicy(updated.rules), trigger).action,
    "reply",
  );
  assert.equal(
    (
      await client.query(
        'UPDATE "AssistantOptions" SET rules=$1 WHERE id=1 AND revision=$2',
        [rules, revision],
      )
    ).rowCount,
    0,
  );
  await client.query("ROLLBACK TO SAVEPOINT test_rules");
  const restored = await read();
  assert.ok(
    restored?.revision === before?.revision &&
      restored?.rules === before?.rules,
  );
  console.log(
    "Rule update, readback, stale write rejection and rollback verified.",
  );
} catch {
  throw Error("Rule storage verification failed. No changes committed.");
} finally {
  await client.query("ROLLBACK").catch(() => {});
  await client.end();
}
