import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  renderLoop,
  renderOneShot,
} from "./mvp-audio-synthesis.mjs";
import {
  measureWav,
  readWav,
  sha256File,
  writeWav,
} from "./mvp-audio-wave-evidence.mjs";

const scriptPath = fileURLToPath(import.meta.url);
const repoRoot = path.resolve(path.dirname(scriptPath), "../..");
const sourcePath = path.join(repoRoot, "assets/source/audio/mvp-candidates-params.json");
const outputRoot = path.join(repoRoot, "assets/generated/audio/mvp-20260806");
const manifestPath = path.join(repoRoot, "assets/manifests/audio/mvp-audio-candidates.json");
const synthesisPath = path.join(path.dirname(scriptPath), "mvp-audio-synthesis.mjs");
const waveEvidencePath = path.join(path.dirname(scriptPath), "mvp-audio-wave-evidence.mjs");
const verifierPath = path.join(path.dirname(scriptPath), "verify-candidates.mjs");

function relativeRepo(filePath) {
  return path.relative(repoRoot, filePath).split(path.sep).join("/");
}

function readParams() {
  return JSON.parse(fs.readFileSync(sourcePath, "utf8"));
}

function commonSource(params, sourceHash) {
  return {
    kind: "internal-procedural-synthesis",
    author: params.author,
    date: params.productionDate,
    url: null,
    sourceHash: `sha256:${sourceHash}`,
    externalSources: [],
    provenance: params.provenance,
    modificationChain: ["source parameters -> deterministic Node.js synthesis -> 24-bit PCM WAV"],
  };
}

function baseEntry(params, source, cue) {
  return {
    cueId: cue.cueId,
    status: "candidate-only",
    optional: false,
    identity: {
      domain: cue.domain,
      entity: cue.entity,
      material: cue.material ?? null,
      event: cue.event,
      era: cue.era,
      purpose: cue.purpose,
    },
    source,
    tool: {
      generator: relativeRepo(scriptPath),
      generatorVersion: params.generatorVersion,
      runtime: "Node.js >=24, built-in modules only",
      preset: cue.preset,
      generationId: null,
    },
    license: {
      licenseRef: "assets/licenses/audio/mvp-procedural-original.md",
      commercialUse: true,
      modification: true,
      embedding: "candidate evidence only; no Runtime consumer",
      attribution: "not required for internal original synthesis",
      aiDisclosure: "GPT-5.6 Luna xhigh in Codex assisted authoring of synthesis code and parameters; no model-generated audio bytes or samples and no external generative audio service were used",
      reviewedBy: "AG-07 worker self-audit pending Owner + AG-11 review",
    },
    playback: cue.playback,
    concurrency: cue.concurrency,
    routing: cue.routing,
    lifecycle: params.lifecycle,
    accessibility: {
      visualEquivalent: cue.visualEquivalent,
      caption: cue.caption,
      monoFoldDown: "one-shot is mono; loop seam is measured after stereo readback",
      reducedRepetition: "same event aggregation contract remains authoritative; this candidate does not schedule playback",
      reducedStimulus: "optional tail may be omitted; visual/text result remains unchanged",
    },
    acceptance: {
      runtimeApproved: false,
      runtimeConsumer: null,
      denseScene: "not tested in Runtime; static candidate only",
      deviceReview: "pending Owner listening review",
      fatigueReview: "pending Owner listening review",
    },
  };
}

function metricsWithFile(filePath, kind) {
  const wav = readWav(filePath);
  return measureWav(wav, kind);
}

async function main() {
  const params = readParams();
  const sourceHash = sha256File(sourcePath);
  const generatorHash = sha256File(scriptPath);
  await fsp.mkdir(outputRoot, { recursive: true });
  await fsp.mkdir(path.dirname(manifestPath), { recursive: true });

  const source = commonSource(params, sourceHash);
  const candidates = [];
  for (const cue of params.cues) {
    const filePath = path.join(outputRoot, `${cue.cueId}.candidate.wav`);
    const wav = renderOneShot(cue, params.defaults);
    writeWav(filePath, wav);
    const entry = baseEntry(params, source, cue);
    entry.file = relativeRepo(filePath);
    entry.kind = "one-shot";
    entry.technical = {
      sampleRate: wav.sampleRate,
      bitDepth: wav.bitDepth,
      channels: wav.channels,
      loopStart: null,
      loopEnd: null,
      runtimeCodec: "WAV source master only; no Runtime export",
    };
    entry.metrics = metricsWithFile(filePath, entry.kind);
    entry.fileSha256 = `sha256:${sha256File(filePath)}`;
    candidates.push(entry);
  }

  const loop = params.loop;
  const loopFileStem = loop.cueId.endsWith(".candidate") ? loop.cueId : `${loop.cueId}.candidate`;
  const loopPath = path.join(outputRoot, `${loopFileStem}.wav`);
  const loopWav = renderLoop(loop, params.defaults);
  writeWav(loopPath, loopWav);
  const loopEntry = baseEntry(params, source, {
    ...loop,
    domain: "music",
    entity: "epoch-foundry",
    material: null,
    event: "optional-short-loop-candidate",
    era: "fireseed-to-frontier direction study",
    purpose: "candidate-only musical direction; never required for game startup",
    playback: loop.playback,
    concurrency: loop.concurrency,
    routing: loop.routing,
    visualEquivalent: "no gameplay meaning; visual state remains authoritative",
    caption: "Optional candidate music loop; not Runtime-approved",
  });
  loopEntry.file = relativeRepo(loopPath);
  loopEntry.kind = "loop";
  loopEntry.optional = true;
  loopEntry.technical = {
    sampleRate: loopWav.sampleRate,
    bitDepth: loopWav.bitDepth,
    channels: loopWav.channels,
    loopStart: 0,
    loopEnd: loopWav.frames,
    loopSamples: loopWav.frames,
    bpm: loop.bpm,
    meter: loop.meter,
    beatsPerBar: loop.beatsPerBar,
    bars: loop.bars,
    durationFormula: loop.durationFormula,
    durationDerivation: {
      bpm: loop.bpm,
      beatsPerBar: loop.beatsPerBar,
      bars: loop.bars,
      seconds: Number((loop.bars * loop.beatsPerBar * 60 / loop.bpm).toFixed(9)),
      frames: loopWav.frames,
    },
    tonalCenter: loop.tonalCenter,
    runtimeCodec: "WAV source master only; no Runtime export",
  };
  loopEntry.metrics = metricsWithFile(loopPath, loopEntry.kind);
  loopEntry.fileSha256 = `sha256:${sha256File(loopPath)}`;
  candidates.push(loopEntry);

  const manifest = {
    schemaVersion: 1,
    batchId: params.batchId,
    status: "candidate-only",
    generatedOn: params.productionDate,
    governanceReferences: [
      {
        document: "docs/art/19-v5-audio-music-production.md",
        sections: ["6.1", "6.2", "6.3", "7", "11.2", "11.3", "12", "13", "15"],
        role: "existing event-family, aggregation, lifecycle, candidate-music, loop, manifest, approved-scope, and non-goal boundaries",
      },
    ],
    batchEvidence: {
      brief: "assets/source/audio/mvp-candidates-brief.md",
      parameters: relativeRepo(sourcePath),
      role: "candidate-batch evidence only; neither file is product authority",
    },
    contracts: ["CONTRACT-V5-AUDIO-001", "CONTRACT-V5-AUDIO-002"],
    generator: {
      path: relativeRepo(scriptPath),
      version: params.generatorVersion,
      runtime: "Node.js >=24 built-in modules only",
      deterministic: true,
      sourceHash: `sha256:${generatorHash}`,
      modules: [
        {
          path: relativeRepo(synthesisPath),
          role: "candidate synthesis and deterministic sample generation",
          sourceHash: `sha256:${sha256File(synthesisPath)}`,
        },
        {
          path: relativeRepo(waveEvidencePath),
          role: "PCM WAV read/write and technical evidence validation",
          sourceHash: `sha256:${sha256File(waveEvidencePath)}`,
        },
      ],
      regeneration: "node tools/audio/generate-candidates.mjs",
      verification: "node tools/audio/verify-candidates.mjs",
      verifierSourceHash: `sha256:${sha256File(verifierPath)}`,
    },
    technicalDefaults: params.defaults,
    provenance: params.provenance,
    externalSources: [],
    runtimePolicy: {
      runtimeApproved: false,
      runtimeConsumer: null,
      missingAssetsMustFailOpenForGameStartup: true,
      webIntegration: false,
    },
    cues: candidates,
  };
  await fsp.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  console.log(JSON.stringify({ manifest: relativeRepo(manifestPath), files: candidates.map((entry) => entry.file), sourceHash: `sha256:${sourceHash}` }, null, 2));
}

main().catch((error) => {
  console.error(error.stack ?? error);
  process.exitCode = 1;
});
