import { chromium, type Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import {
  mkdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Server } from "node:http";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  hashDirectory,
  renderSha256Sums,
  sha256File
} from "./local-flow-diagnostic-artifacts";
import {
  R10_BLIND_PAIR_COUNT,
  R10_CAPTURE_COUNT,
  R10_CAPTURE_VIEWPORT,
  createR10CapturePlans
} from "./r10-world-machine-capture-config";
import {
  captureR10Plan,
  type R10CaptureRecord,
  type R10ProductionCaptureIdentity
} from "./r10-world-machine-capture-browser";
import { assertOpaqueR10RoundId } from "./r10-world-machine-blind-contract";

const ROUND_ID = assertOpaqueR10RoundId(
  requiredEnvironment("FLUXLOOM_R10_CAPTURE_ROUND")
);
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const STAGING_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  `.${ROUND_ID}.staging-${process.pid}`
);
const CAPTURE_ROOT = path.join(STAGING_ROOT, "captures");
const plans = createR10CapturePlans();

await assertAbsent(OUTPUT_ROOT);
await rm(STAGING_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });

let server: Server | null = null;
let browser: Browser | null = null;
let published = false;

try {
  const entrypointPath = path.resolve("dist", "index.html");
  const entrypointSha256 = await sha256File(entrypointPath);
  const distSha256 = await hashDirectory(path.resolve("dist"));
  const started = await startStaticBuildServer();
  server = started.server;
  browser = await chromium.launch({
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding"
    ]
  });
  const production: R10ProductionCaptureIdentity = {
    browser: `chromium ${browser.version()}`,
    entrypointSha256,
    distSha256
  };
  const captures: R10CaptureRecord[] = [];
  for (const plan of plans) {
    captures.push(
      await captureR10Plan(
        browser,
        started.origin,
        STAGING_ROOT,
        CAPTURE_ROOT,
        plan,
        production
      )
    );
  }
  validateCompletedCaptures(captures);

  const manifest = {
    schemaVersion: 1,
    gate: "world-machine-static-matrix-v1",
    status: "pass",
    failClosed: true,
    blindRoundEligible: true,
    roundId: ROUND_ID,
    generatedAtIso: new Date().toISOString(),
    build: {
      production: true,
      entrypoint: "dist/index.html",
      ...production,
      repository: repositoryIdentity(),
      contentVersion: SIMULATION_CONTENT.contentVersion,
      rulesetVersion: SIMULATION_CONTENT.rulesetVersion,
      operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`
    },
    contract: {
      viewport: R10_CAPTURE_VIEWPORT,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: true,
      captureMode: "static-deterministic",
      screenshotScale: "device",
      captureCount: R10_CAPTURE_COUNT,
      blindPairCount: R10_BLIND_PAIR_COUNT,
      sourceIdentityExposure: "capture-private-only",
      grayscaleProfile:
        "Chromium CDP Emulation.setEmulatedVisionDeficiency: achromatopsia",
      productionPresentation: "living-workshop-capture"
    },
    plans,
    captures,
    validation: {
      exactCaptureCount: true,
      exactBlindPairCount: true,
      uniqueCaptureIds: true,
      uniqueFiles: true,
      requestedArtWithoutFallback: true,
      zeroRuntimeErrors: true,
      exactSeedTickZoomDpr: true,
      grayscaleProfilesNonNoOp: true
    },
    claimBoundary: {
      proves: [
        "the recorded production build rendered every declared matrix slot",
        "the frozen fixture, camera, zoom, DPR and vision profile were recorded per frame",
        "the twelve declared frames are eligible inputs for an independently built anonymous packet"
      ],
      doesNotProve: [
        "visual preference or commercial quality before independent scores are locked",
        "motion quality, frame pacing, sound, gameplay comprehension or human playtest success",
        "source identity of a later anonymous comparison"
      ]
    }
  };
  const manifestFile = "capture-manifest.json";
  await writeFile(
    path.join(STAGING_ROOT, manifestFile),
    `${JSON.stringify(manifest, null, 2)}\n`
  );
  const ledgerInputs = await Promise.all([
    ...captures.map(async ({ file }) => ({
      file,
      sha256: await sha256File(path.join(STAGING_ROOT, file))
    })),
    (async () => ({
      file: manifestFile,
      sha256: await sha256File(path.join(STAGING_ROOT, manifestFile))
    }))()
  ]);
  await writeFile(
    path.join(STAGING_ROOT, "SHA256SUMS.txt"),
    renderSha256Sums(ledgerInputs)
  );
  await rename(STAGING_ROOT, OUTPUT_ROOT);
  published = true;

  console.log(
    JSON.stringify(
      {
        gate: manifest.gate,
        status: manifest.status,
        roundId: ROUND_ID,
        output: OUTPUT_ROOT,
        captures: captures.length,
        blindPairs: captures.filter(({ pairKey }) => pairKey !== null)
          .length,
        entrypointSha256,
        distSha256
      },
      null,
      2
    )
  );
} finally {
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server);
  if (!published) {
    await rm(STAGING_ROOT, { recursive: true, force: true });
  }
}

function validateCompletedCaptures(
  captures: readonly R10CaptureRecord[]
): void {
  invariant(
    captures.length === R10_CAPTURE_COUNT,
    `captured ${captures.length}, expected ${R10_CAPTURE_COUNT}`
  );
  invariant(
    new Set(captures.map(({ id }) => id)).size === captures.length,
    "capture IDs are not unique"
  );
  invariant(
    new Set(captures.map(({ file }) => file)).size === captures.length,
    "capture files are not unique"
  );
  invariant(
    captures.filter(({ pairKey }) => pairKey !== null).length ===
      R10_BLIND_PAIR_COUNT,
    "blind-pair capture count differs"
  );
  for (const capture of captures) {
    invariant(
      capture.runtimeErrors.page.length === 0 &&
        capture.runtimeErrors.console.length === 0 &&
        capture.runtimeErrors.request.length === 0,
      `${capture.id} contains runtime errors`
    );
    invariant(!capture.art.fallback, `${capture.id} used fallback art`);
  }
  for (const gray of captures.filter(
    ({ visionProfile }) => visionProfile === "achromatopsia"
  )) {
    const color = captures.find(
      (candidate) =>
        candidate.sceneId === gray.sceneId &&
        candidate.seed === gray.seed &&
        candidate.zoom === gray.zoom &&
        candidate.deviceScaleFactor === gray.deviceScaleFactor &&
        candidate.visionProfile === "color"
    );
    invariant(color, `${gray.id} has no matched color capture`);
    invariant(
      color.sha256 !== gray.sha256,
      `${gray.id} grayscale profile produced a no-op image`
    );
  }
}

function repositoryIdentity(): Record<string, unknown> {
  try {
    const worktreeRoot = execFileSync(
      "git",
      ["rev-parse", "--show-toplevel"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();
    const status = execFileSync(
      "git",
      ["status", "--short", "--untracked-files=normal"],
      { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }
    ).trim();
    let commit: string | null = null;
    try {
      commit =
        execFileSync("git", ["rev-parse", "HEAD"], {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"]
        }).trim() || null;
    } catch {
      commit = null;
    }
    const entries = status ? status.split(/\r?\n/) : [];
    return {
      vcs: "git",
      worktreeRoot,
      headState: commit ? "commit" : "unborn",
      commit,
      dirty: entries.length > 0,
      statusEntryCount: entries.length,
      statusSha256: sha256(Buffer.from(status, "utf8"))
    };
  } catch {
    return {
      vcs: "none",
      worktreeRoot: null,
      headState: "not-a-git-worktree",
      commit: null,
      dirty: true,
      statusEntryCount: null,
      statusSha256: null
    };
  }
}

async function assertAbsent(filename: string): Promise<void> {
  try {
    await stat(filename);
  } catch (error) {
    if (isMissingPath(error)) return;
    throw error;
  }
  throw new Error(`Refusing to overwrite evidence: ${filename}`);
}

function requiredEnvironment(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isMissingPath(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

function invariant(
  condition: unknown,
  message: string
): asserts condition {
  if (!condition) throw new Error(message);
}
