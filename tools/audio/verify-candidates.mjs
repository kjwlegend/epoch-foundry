import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  measureWav,
  readWav,
  sha256File,
  validateMetrics,
} from "./mvp-audio-wave-evidence.mjs";

const scriptPath = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(scriptPath), "../..");
const manifestPath = path.join(repoRoot, "assets/manifests/audio/mvp-audio-candidates.json");
const paramsPath = path.join(repoRoot, "assets/source/audio/mvp-candidates-params.json");
const generatedRoot = path.join(repoRoot, "assets/generated/audio/mvp-20260806");

const REQUIRED_CUES = [
  "audio.ui.building.place",
  "audio.ui.building.invalid",
  "audio.machine.wood-processing.complete",
  "audio.civilization.headquarters.complete",
  "audio.civilization.outpost.complete",
  "audio.civilization.supply.qualified",
  "audio.civilization.supply.interrupted",
  "audio.civilization.era.qualified",
  "audio.ui.era.confirmed",
  "audio.civilization.era.activated",
  "audio.ui.confirm",
];

function relativeRepo(filePath) {
  return path.relative(repoRoot, filePath).split(path.sep).join("/");
}

function fail(checks, message) {
  checks.push({ pass: false, message });
}

function pass(checks, message) {
  checks.push({ pass: true, message });
}

function assertWithin(candidatePath, parentPath) {
  const relative = path.relative(parentPath, candidatePath);
  return relative && !relative.startsWith("..") && !path.isAbsolute(relative);
}

function verify() {
  const checks = [];
  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const paramsHash = `sha256:${sha256File(paramsPath)}`;
  const generatorPath = path.join(repoRoot, "tools/audio/generate-candidates.mjs");
  const synthesisPath = path.join(repoRoot, "tools/audio/mvp-audio-synthesis.mjs");
  const waveEvidencePath = path.join(repoRoot, "tools/audio/mvp-audio-wave-evidence.mjs");
  const cues = manifest.cues ?? [];
  const ids = cues.map((cue) => cue.cueId);

  if (manifest.status === "candidate-only" && manifest.runtimePolicy?.runtimeApproved === false) pass(checks, "manifest is candidate-only and not Runtime-approved");
  else fail(checks, "manifest must remain candidate-only and runtimeApproved=false");
  if (manifest.externalSources?.length === 0 && manifest.generator?.runtime.includes("built-in modules")) pass(checks, "no external sources and no external synthesis dependency declared");
  else fail(checks, "external source or dependency declaration found");
  const authority = manifest.governanceReferences?.[0];
  const expectedSections = ["6.1", "6.2", "6.3", "7", "11.2", "11.3", "12", "13", "15"];
  if (manifest.sourceOfTruth === undefined
    && authority?.document === "docs/art/19-v5-audio-music-production.md"
    && JSON.stringify(authority.sections) === JSON.stringify(expectedSections)) {
    pass(checks, "manifest references only existing audio governance sections");
  } else fail(checks, "manifest authority pointer is missing, stale, or claims product sourceOfTruth");
  if (manifest.batchEvidence?.brief === "assets/source/audio/mvp-candidates-brief.md"
    && manifest.batchEvidence?.parameters === "assets/source/audio/mvp-candidates-params.json"
    && manifest.batchEvidence?.role.includes("neither file is product authority")) {
    pass(checks, "brief and parameters are identified as batch evidence only");
  } else fail(checks, "batch evidence boundary is missing or authoritative");
  const moduleHashes = new Map((manifest.generator?.modules ?? []).map((module) => [module.path, module.sourceHash]));
  if (manifest.generator?.sourceHash === `sha256:${sha256File(generatorPath)}`
    && moduleHashes.get("tools/audio/mvp-audio-synthesis.mjs") === `sha256:${sha256File(synthesisPath)}`
    && moduleHashes.get("tools/audio/mvp-audio-wave-evidence.mjs") === `sha256:${sha256File(waveEvidencePath)}`
    && manifest.generator?.verifierSourceHash === `sha256:${sha256File(scriptPath)}`) {
    pass(checks, "generator, named modules, and verifier hashes match readback");
  } else fail(checks, "generator, named module, or verifier hash is stale");
  if (new Set(ids).size === ids.length) pass(checks, "cue IDs are unique");
  else fail(checks, "duplicate cue ID");
  for (const cueId of REQUIRED_CUES) {
    if (ids.includes(cueId)) pass(checks, `required frozen cue mapped: ${cueId}`);
    else fail(checks, `missing required frozen cue: ${cueId}`);
  }

  const expectedFiles = new Set();
  for (const cue of cues) {
    const filePath = path.resolve(repoRoot, cue.file);
    expectedFiles.add(filePath);
    if (!assertWithin(filePath, generatedRoot)) {
      fail(checks, `${cue.cueId}: file is outside generated audio directory`);
      continue;
    }
    if (!fs.existsSync(filePath)) {
      fail(checks, `${cue.cueId}: missing ${cue.file}`);
      continue;
    }
    if (cue.source?.sourceHash !== paramsHash) fail(checks, `${cue.cueId}: source hash does not match source parameters`);
    else pass(checks, `${cue.cueId}: source hash matches params`);
    if (cue.status !== "candidate-only" || cue.acceptance?.runtimeApproved !== false || cue.acceptance?.runtimeConsumer !== null) {
      fail(checks, `${cue.cueId}: runtime approval/consumer boundary is not fail-closed`);
    } else pass(checks, `${cue.cueId}: no Runtime approval or consumer`);
    let wav;
    try {
      wav = readWav(filePath);
      pass(checks, `${cue.cueId}: WAV parses`);
    } catch (error) {
      fail(checks, `${cue.cueId}: WAV parse failed: ${error.message}`);
      continue;
    }
    const metrics = measureWav(wav, cue.kind);
    if (!validateMetrics(metrics, cue.kind)) fail(checks, `${cue.cueId}: audio metrics failed: ${JSON.stringify(metrics)}`);
    else pass(checks, `${cue.cueId}: ${cue.kind} technical/audio metrics pass`);
    if (cue.kind === "loop") {
      const expectedSeconds = cue.technical.bars * cue.technical.beatsPerBar * 60 / cue.technical.bpm;
      const expectedFrames = Math.round(expectedSeconds * wav.sampleRate);
      if (wav.frames !== expectedFrames || cue.technical.durationDerivation?.frames !== expectedFrames) {
        fail(checks, `${cue.cueId}: duration derivation mismatch; expected ${expectedFrames} frames from bars*beatsPerBar*60/bpm`);
      } else pass(checks, `${cue.cueId}: duration derives from ${cue.technical.bars} bars x ${cue.technical.beatsPerBar}/4 at ${cue.technical.bpm} BPM`);
    }
    if (JSON.stringify(metrics) !== JSON.stringify(cue.metrics)) fail(checks, `${cue.cueId}: manifest metrics differ from readback`);
    else pass(checks, `${cue.cueId}: manifest metrics match readback`);
    const hash = `sha256:${sha256File(filePath)}`;
    if (cue.fileSha256 !== hash) fail(checks, `${cue.cueId}: file SHA-256 missing or stale`);
    else pass(checks, `${cue.cueId}: file SHA-256 matches`);
  }

  const actualFiles = fs.existsSync(generatedRoot)
    ? fs.readdirSync(generatedRoot).filter((name) => name.endsWith(".wav")).map((name) => path.join(generatedRoot, name))
    : [];
  for (const filePath of actualFiles) {
    if (!expectedFiles.has(filePath)) fail(checks, `orphan generated WAV: ${relativeRepo(filePath)}`);
  }
  if (actualFiles.length === expectedFiles.size) pass(checks, "generated WAV set has no undeclared files");
  else fail(checks, `generated WAV count mismatch: actual=${actualFiles.length} expected=${expectedFiles.size}`);

  const failed = checks.filter((check) => !check.pass);
  const result = {
    manifest: relativeRepo(manifestPath),
    passed: failed.length === 0,
    checkCount: checks.length,
    failedCount: failed.length,
    files: cues.map((cue) => ({ cueId: cue.cueId, file: cue.file, sha256: cue.fileSha256, metrics: cue.metrics })),
    checks,
  };
  console.log(JSON.stringify(result, null, 2));
  return result.passed;
}

process.exitCode = verify() ? 0 : 1;
