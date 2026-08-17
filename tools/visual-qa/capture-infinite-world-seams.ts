import { chromium, type Browser } from "@playwright/test";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Server } from "node:http";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  captureInfiniteWorldSeamPlan
} from "./infinite-world-browser-capture";
import type {
  InfiniteWorldSequenceRecord
} from "./infinite-world-capture-record";
import {
  INFINITE_WORLD_CANVAS_ISOLATION_CSS
} from "./infinite-world-browser-authority";
import {
  INFINITE_WORLD_ORACLE_DEVICE_SCALE_FACTOR,
  INFINITE_WORLD_ORACLE_GUTTER_PX,
  INFINITE_WORLD_ORACLE_MIN_OVERLAP_CELLS,
  INFINITE_WORLD_ORACLE_PAN_CELLS,
  INFINITE_WORLD_ORACLE_VIEWPORT,
  INFINITE_WORLD_ORACLE_ZOOMS,
  createInfiniteWorldSeamPlans
} from "./infinite-world-seam-plan";
import { createVisualSceneFixture } from "./visual-scenarios";

const ROUND_ID = validRoundId(
  process.env.FLUXLOOM_INFINITE_WORLD_ROUND ??
    "r-infinite-world-raster-oracle"
);
const OUTPUT_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  ROUND_ID
);
const CAPTURE_ROOT = path.join(OUTPUT_ROOT, "captures");
const DIFF_ROOT = path.join(OUTPUT_ROOT, "diffs");
const DIAGNOSTIC_ROOT = path.join(
  OUTPUT_ROOT,
  "diagnostics"
);
const MANIFEST_PATH = path.join(
  OUTPUT_ROOT,
  "infinite-world-raster-manifest.json"
);
const fixture = createVisualSceneFixture("factory");
const plans = createInfiniteWorldSeamPlans();
const sequences: InfiniteWorldSequenceRecord[] = [];
const executionErrors: string[] = [];
let browser: Browser | null = null;
let server: Server | null = null;
let origin: string | null = null;
let browserIdentity: string | null = null;
let entrypointSha256: string | null = null;

await rm(OUTPUT_ROOT, { recursive: true, force: true });
await Promise.all([
  mkdir(CAPTURE_ROOT, { recursive: true }),
  mkdir(DIFF_ROOT, { recursive: true }),
  mkdir(DIAGNOSTIC_ROOT, { recursive: true })
]);

try {
  entrypointSha256 = sha256(
    await readFile(path.resolve("dist", "index.html"))
  );
  const buildServer = await startStaticBuildServer();
  server = buildServer.server;
  origin = buildServer.origin;
  browser = await chromium.launch({
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding"
    ]
  });
  browserIdentity = `chromium ${browser.version()}`;
  const analysisContext = await browser.newContext({
    viewport: { width: 640, height: 480 },
    deviceScaleFactor: 1
  });
  try {
    const analysisPage = await analysisContext.newPage();
    // Localhost is a trustworthy browser origin, so Web Crypto is available
    // for the decoded RGBA SHA-256. An opaque setContent/about:blank origin is
    // intentionally not accepted because `crypto.subtle` is unavailable.
    await analysisPage.goto(`${origin}/fixture`);
    // tsx annotates nested functions serialized by Playwright with this
    // harmless naming helper. Install the helper as raw browser JavaScript so
    // the analysis page never depends on a Node-side transform runtime.
    await analysisPage.addScriptTag({
      content:
        "globalThis.__name = function(value) { return value; };"
    });
    for (const plan of plans) {
      const record = await captureInfiniteWorldSeamPlan(
        browser,
        analysisPage,
        origin,
        fixture,
        plan,
        {
          outputRoot: OUTPUT_ROOT,
          captureRoot: CAPTURE_ROOT,
          diffRoot: DIFF_ROOT,
          diagnosticRoot: DIAGNOSTIC_ROOT
        }
      );
      sequences.push(record);
      await writeManifest();
    }
  } finally {
    await analysisContext.close();
  }
} catch (error) {
  executionErrors.push(errorMessage(error));
} finally {
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server);
  await writeManifest();
}

const passed = gatePassed();
console.log(
  JSON.stringify(
    {
      gate: "infinite-world-production-raster-seam",
      status: passed ? "pass" : "fail",
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      sequences: sequences.length,
      passedSequences: sequences.filter(
        ({ status }) => status === "pass"
      ).length,
      failedSequences: sequences.filter(
        ({ status }) => status === "fail"
      ).length,
      executionErrors,
      browser: browserIdentity,
      entrypointSha256
    },
    null,
    2
  )
);
if (!passed) process.exitCode = 1;

async function writeManifest(): Promise<void> {
  const minimumOverlap = Math.min(
    ...plans.map(
      ({ horizontalViewportOverlapCells }) =>
        horizontalViewportOverlapCells
    )
  );
  const manifest = {
    schemaVersion: 1,
    gate: "infinite-world-production-raster-seam",
    status: gatePassed() ? "pass" : "fail",
    failClosed: true,
    roundId: ROUND_ID,
    build: {
      production: true,
      entrypoint: "dist/index.html",
      entrypointSha256,
      contentVersion: SIMULATION_CONTENT.contentVersion,
      rulesetVersion: SIMULATION_CONTENT.rulesetVersion,
      browser: browserIdentity,
      operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`,
      origin,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: true
    },
    fixture: {
      sceneId: fixture.id,
      seed: fixture.seed,
      tick: fixture.tick,
      serializedSaveSha256: sha256(
        Buffer.from(fixture.serialized, "utf8")
      ),
      buildingCount: fixture.buildingCount,
      itemCount: fixture.itemCount
    },
    contract: {
      cameraQuery:
        "?visual-qa=1&camera=<integer-x>,<integer-y>&world-zoom=<0.5..1.8>",
      cameraMetadata: [
        "data-camera-cell-x",
        "data-camera-cell-y",
        "data-world-zoom",
        "data-world-x",
        "data-world-y"
      ],
      viewport: INFINITE_WORLD_ORACLE_VIEWPORT,
      deviceScaleFactor:
        INFINITE_WORLD_ORACLE_DEVICE_SCALE_FACTOR,
      zooms: INFINITE_WORLD_ORACLE_ZOOMS,
      panCells: INFINITE_WORLD_ORACLE_PAN_CELLS,
      cameraSequence: ["A", "B", "A"],
      minimumHorizontalOverlapCells:
        INFINITE_WORLD_ORACLE_MIN_OVERLAP_CELLS,
      actualMinimumHorizontalOverlapCells:
        Math.round(minimumOverlap * 1_000) / 1_000,
      coreWorldRectCells: { width: 5, height: 5 },
      antiAliasGutterPixels:
        INFINITE_WORLD_ORACLE_GUTTER_PX,
      comparison: "decoded RGBA exact equality",
      mismatchTolerancePixels: 0,
      mismatchToleranceChannelDelta: 0,
      productionCanvasIsolation: {
        purpose:
          "remove Preact HUD and the CSS vignette while preserving the production Pixi canvas",
        cssSha256: sha256(
          Buffer.from(
            INFINITE_WORLD_CANVAS_ISOLATION_CSS,
            "utf8"
          )
        )
      }
    },
    coverage: {
      originCrossing: true,
      negativeCoordinates: true,
      negativeFarCoordinateCells: -100_000,
      positiveFarCoordinateCells: 100_000,
      direction: "horizontal-east-west",
      sequenceCountExpected: plans.length,
      sequenceCountCaptured: sequences.length
    },
    claimBoundary: {
      provesWhenPassing: [
        "same-seed same-tick adjacent-window shared raster equality",
        "A-to-B-to-A raster stability",
        "production Chromium camera metadata at origin and plus/minus 100000 cells",
        "real paused marker, frozen tick, and zero recorded page or console errors"
      ],
      doesNotProve: [
        "simulation resource authority or far-field resource density",
        "semantic primitive equality",
        "vertical or diagonal window seams",
        "pan performance budgets",
        "mathematical infinity beyond the recorded coordinate envelope"
      ]
    },
    plans,
    sequences,
    executionErrors
  };
  await writeFile(
    MANIFEST_PATH,
    `${JSON.stringify(manifest, null, 2)}\n`
  );
}

function gatePassed(): boolean {
  return (
    executionErrors.length === 0 &&
    sequences.length === plans.length &&
    sequences.every(({ status }) => status === "pass")
  );
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function validRoundId(value: string): string {
  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(value) || value.includes("..")) {
    throw new Error(
      "FLUXLOOM_INFINITE_WORLD_ROUND must be a simple artifact directory name"
    );
  }
  return value;
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
