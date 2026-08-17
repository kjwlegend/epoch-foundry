import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { sha256File } from "../mvp-audio-wave-evidence.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const generator = path.join(repoRoot, "tools/audio/generate-candidates.mjs");
const verifier = path.join(repoRoot, "tools/audio/verify-candidates.mjs");
const manifestPath = path.join(repoRoot, "assets/manifests/audio/mvp-audio-candidates.json");

function hash(filePath) {
  return sha256File(filePath);
}

function wavHashes() {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  return new Map(manifest.cues.map((cue) => [cue.cueId, hash(path.join(repoRoot, cue.file))]));
}

test("generator is byte-deterministic", () => {
  execFileSync(process.execPath, [generator], { cwd: repoRoot, stdio: "ignore" });
  const first = wavHashes();
  const firstManifest = hash(manifestPath);
  execFileSync(process.execPath, [generator], { cwd: repoRoot, stdio: "ignore" });
  const second = wavHashes();
  assert.deepEqual([...second], [...first]);
  assert.equal(hash(manifestPath), firstManifest);
});

test("candidate manifest passes static and audio verification", () => {
  execFileSync(process.execPath, [generator], { cwd: repoRoot, stdio: "ignore" });
  execFileSync(process.execPath, [verifier], { cwd: repoRoot, stdio: "ignore" });
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  assert.equal(manifest.status, "candidate-only");
  assert.equal(manifest.runtimePolicy.runtimeApproved, false);
  assert.equal(manifest.runtimePolicy.runtimeConsumer, null);
  assert.equal(manifest.cues.length, 12);
  assert.ok(manifest.cues.every((cue) => cue.source.externalSources.length === 0));
  assert.ok(manifest.cues.every((cue) => cue.fileSha256?.startsWith("sha256:")));
  const loop = manifest.cues.find((cue) => cue.kind === "loop");
  assert.equal(loop.technical.bars, 2);
  assert.equal(loop.technical.beatsPerBar, 4);
  assert.equal(loop.technical.durationDerivation.frames, loop.metrics.frames);
  assert.equal(loop.source.provenance.externalGenerativeAudioService, false);
  assert.equal(loop.source.provenance.modelGeneratedAudioBytesOrSamples, false);
  assert.match(loop.source.provenance.authoringAssistance, /GPT-5\.6 Luna xhigh/);
});
