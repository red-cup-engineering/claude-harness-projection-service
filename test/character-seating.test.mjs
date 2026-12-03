import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { verifySeatings } from "../src/projector.mjs";

test("Claude seat verification requires a canonical AI Character and a settled matching incumbency", (t) => {
  const repoRoot = mkdtempSync(join(tmpdir(), "claude-seat-"));
  t.after(() => rmSync(repoRoot, { recursive: true, force: true }));
  const seating = { character: "character.json", incumbency: "incumbency.json" };
  const policy = {
    rootOffice: "root-office",
    colleagueOffices: ["test-office.json"],
    colleagueSeatings: { "test-office": seating },
  };
  const character = { id: "test-role", name: "Test Role", description: "Studies archived records." };
  const incumbency = { office: "test-office", holder: character.id, recognition: "t", induction: "t" };
  const write = (path, contents) => writeFileSync(join(repoRoot, path), JSON.stringify(contents));
  const verify = () => verifySeatings({ policy, repoRoot, incumbenciesDir: repoRoot });
  write(seating.incumbency, incumbency);

  write(seating.character, { ...character, kind: "ai" });
  assert.doesNotThrow(verify);
  for (const declaration of [character, { ...character, kind: "person" }]) {
    write(seating.character, declaration);
    assert.throws(verify, /requires explicit kind ai/);
  }
  for (const declaration of [
    { ...character, kind: "session" },
    { ...character, kind: "ai", description: undefined },
    { ...character, kind: "harness", platform: "claude" },
  ]) {
    write(seating.character, declaration);
    assert.throws(verify, /invalid Character declaration/);
  }
  write(seating.character, { ...character, id: "different-role", kind: "ai" });
  assert.throws(verify, /incumbency holder/);
  write(seating.character, { ...character, kind: "ai" });
  write(seating.incumbency, { ...incumbency, induction: "f" });
  assert.throws(verify, /required double settlement/);
});
