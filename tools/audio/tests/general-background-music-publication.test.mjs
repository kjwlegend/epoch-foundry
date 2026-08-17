import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = new URL("../../..", import.meta.url);
const rootPath = fileURLToPath(root);
const script = fileURLToPath(new URL("../publish-general-background-music.mjs", import.meta.url));
const manifestPath = new URL(
  "../../../assets/manifests/audio/general-background-music-v1.json",
  import.meta.url
);

function hash(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

test("general music publication is source-exact and manifest-declared", () => {
  execFileSync(process.execPath, [script], { cwd: rootPath, stdio: "ignore" });
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.status, "runtime-approved");
  assert.equal(manifest.tracks.length, 5);
  for (const track of manifest.tracks) {
    const bytes = readFileSync(new URL(`../../../${track.file}`, import.meta.url));
    assert.equal(`sha256:${hash(bytes)}`, track.fileSha256);
    assert.equal(track.sourceSha256, track.fileSha256);
    assert.equal(track.acceptance.runtimeApproved, true);
  }
});
