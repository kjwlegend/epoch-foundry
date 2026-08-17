import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  readdir,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  decodeSave
} from "@fluxloom/sim";
import { createLargeRuntimeFixture } from "./large-runtime-fixture";
import {
  beginRuntimeSampling,
  installRuntimeSampling,
  measurePauseInput,
  readRuntimeSamples
} from "./browser-runtime-sampling";
import {
  readBrowserGraphicsEnvironment
} from "./browser-graphics-environment";
import {
  round,
  runtimeStatistics,
  type RuntimeStatistics
} from "./runtime-statistics";
import {
  FRAME_P95_BUDGET_MS,
  INPUT_MAX_BUDGET_MS,
  INPUT_P95_BUDGET_MS,
  LONG_TASK_HARD_MS,
  evaluateRuntimeGate,
  parseRuntimeProfile,
  runtimeProfileHeadless,
  validateRuntimeEnvironment
} from "./runtime-profile";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "./static-build-server";
import {
  installRuntimeFixture,
  readRuntimeSave
} from "./runtime-fixture-storage";

const RUN_DURATION_MS = 7_000;
const CALIBRATION_DURATION_MS = 2_000;
const PROFILE = parseRuntimeProfile(
  process.env.FLUXLOOM_RUNTIME_PROFILE
);
const MACHINE_ART = machineArtFromEnvironment();
const EXTRACTOR_ART = extractorArtFromEnvironment();
const SPECIALIST_ART = specialistArtFromEnvironment();
const entrypointSha256 = sha256(
  await readFile(path.resolve("dist", "index.html"))
);
const specialistChunk = (
  await readdir(path.resolve("dist", "assets"))
).find((file) =>
  file.startsWith("specialist-extractor-volumetric-v1-")
);
const specialistChunkSha256 = specialistChunk
  ? sha256(
      await readFile(
        path.resolve("dist", "assets", specialistChunk)
      )
    )
  : null;

const fixture = createLargeRuntimeFixture();
const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  headless: runtimeProfileHeadless(PROFILE),
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});

try {
  const graphics = await readBrowserGraphicsEnvironment(
    browser,
    PROFILE
  );
  const blankCalibration = await measureBlankCalibration(
    browser
  );
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1
  });
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.goto(`${origin}/fixture`);
  await installRuntimeFixture(page, fixture.serialized);
  await installRuntimeSampling(page);

  const navigationStarted = performance.now();
  await page.goto(runtimeArtUrl(origin));
  await page.bringToFront();
  await page.locator("canvas").waitFor({ state: "visible" });
  const artStatus = await page.evaluate(() => {
    const dataset = document.documentElement.dataset;
    return {
      requestedMachineArt: dataset.machineArtRequested ?? null,
      actualMachineArt: dataset.machineArt ?? null,
      requestedExtractorArt:
        dataset.extractorArtRequested ?? null,
      actualExtractorArt: dataset.extractorArt ?? null,
      requestedSpecialistArt:
        dataset.specialistArtRequested ?? null,
      actualSpecialistArt: dataset.specialistArt ?? null,
      machineFallback: dataset.machineArtFallback ?? null,
      specialistFallback:
        dataset.specialistArtFallback ?? null
    };
  });
  if (
    artStatus.machineFallback ||
    artStatus.specialistFallback ||
    artStatus.requestedMachineArt !== artStatus.actualMachineArt ||
    artStatus.requestedExtractorArt !==
      artStatus.actualExtractorArt ||
    artStatus.requestedSpecialistArt !==
      artStatus.actualSpecialistArt ||
    artStatus.requestedSpecialistArt !== SPECIALIST_ART
  ) {
    throw new Error(
      `Requested runtime art was not loaded; candidate performance evidence is invalid: ${JSON.stringify(
        artStatus
      )}`
    );
  }
  const loadMs = performance.now() - navigationStarted;

  await setSimulationPaused(page, true);
  await beginRuntimeSampling(page);
  await page.waitForTimeout(CALIBRATION_DURATION_MS);
  const pausedCalibrationSamples =
    await readRuntimeSamples(page);
  const pausedCalibration = runtimeStatistics(
    pausedCalibrationSamples.frameIntervals
  );
  await setSimulationPaused(page, false);

  await beginRuntimeSampling(page);
  for (let index = 0; index < 6; index += 1) {
    await measurePauseInput(
      page,
      index % 2 === 0 ? "暂停" : "继续"
    );
    await page.waitForTimeout(120);
  }
  const inputSamples = await readRuntimeSamples(page);
  await assertSimulationRunning(page);

  await beginRuntimeSampling(page);
  const runningStartedAt = performance.now();
  await page.waitForTimeout(RUN_DURATION_MS);
  const runningElapsedMs = performance.now() - runningStartedAt;
  const samples = await readRuntimeSamples(page);
  const stored = await readRuntimeSave(page);
  const restored = Simulation.fromSave(
    decodeSave(stored.canonical, SIMULATION_CONTENT),
    SIMULATION_CONTENT
  );
  const restoredSnapshot = restored.snapshot();
  if (
    samples.frameIntervals.length === 0 ||
    inputSamples.inputLatencies.length === 0
  ) {
    throw new Error(
      `Runtime instrumentation produced no samples: ${JSON.stringify(
        {
          frameIntervals: samples.frameIntervals.length,
          inputLatencies: inputSamples.inputLatencies.length,
          longTasks: samples.longTasks.length,
          pageErrors
        }
      )}`
    );
  }
  const frame = runtimeStatistics(samples.frameIntervals);
  const input = runtimeStatistics(inputSamples.inputLatencies);
  const longTask = samples.longTasks.length
    ? runtimeStatistics(samples.longTasks)
    : null;
  const integrityPassed =
    restoredSnapshot.buildings.length === fixture.buildings &&
    restoredSnapshot.buildings.reduce(
      (count, building) =>
        count +
        (building.kind === "extractor"
          ? building.outputQueue.length
          : building.kind === "splitter-four-phase"
            ? Number(building.inputLeftItem !== null) +
              Number(building.inputRightItem !== null)
            : building.item
              ? 1
              : 0),
      0
    ) === fixture.items &&
    stored.backup !== null;
  const calibration = {
    blank: blankCalibration,
    paused: pausedCalibration
  };
  const environment = validateRuntimeEnvironment(
    PROFILE,
    graphics,
    calibration
  );
  const status = evaluateRuntimeGate({
    environment,
    frame,
    input,
    longTask,
    pageErrors,
    integrityPassed
  });
  const passed = status === "passed";

  const report = {
    measuredAt: new Date().toISOString(),
    browser: "chromium",
    profile: PROFILE,
    status,
    environment: {
      ...graphics,
      valid: environment.valid,
      invalidReasons: environment.reasons
    },
    productionBuild: {
      production: true,
      entrypointSha256,
      specialistChunk: specialistChunk ?? null,
      specialistChunkSha256
    },
    machineArt: MACHINE_ART,
    extractorArt: EXTRACTOR_ART,
    specialistArt: SPECIALIST_ART,
    artStatus,
    fixture: {
      buildings: fixture.buildings,
      items: fixture.items,
      encodedBytes: new TextEncoder().encode(
        fixture.serialized
      ).byteLength
    },
    calibrationDurationMs: CALIBRATION_DURATION_MS,
    calibration,
    inputSampleWindow: {
      interactions: input.samples
    },
    runningSampleWindow: {
      requestedDurationMs: RUN_DURATION_MS,
      actualDurationMs: round(runningElapsedMs),
      simulationState: "running"
    },
    loadMs: round(loadMs),
    frame,
    input,
    longTask,
    phases: Object.fromEntries(
      Object.entries(samples.phaseDurations).map(
        ([name, durations]) => [
          name,
          durations.length
            ? runtimeStatistics(durations)
            : null
        ]
      )
    ),
    phaseSpikes: samples.phaseSpikes.map((spike) => ({
      name: spike.name,
      afterSampleStartMs: round(
        spike.startedAt - samples.sampleStartedAt
      ),
      durationMs: round(spike.duration)
    })),
    longestAnimationFrames: [...samples.longAnimationFrames]
      .sort((first, second) => second.duration - first.duration)
      .slice(0, 5),
    heapUsedMiB:
      samples.heapUsedMiB === null
        ? null
        : round(samples.heapUsedMiB),
    autosaveBackupPresent: stored.backup !== null,
    pageErrors,
    budgets: {
      frameP95Ms: FRAME_P95_BUDGET_MS,
      inputP95Ms: INPUT_P95_BUDGET_MS,
      inputMaxMs: INPUT_MAX_BUDGET_MS,
      longTaskMaxMs: LONG_TASK_HARD_MS
    },
    integrityPassed,
    passed
  };
  const output = process.env.FLUXLOOM_RUNTIME_OUTPUT;
  if (output) {
    const outputPath = path.resolve(output);
    await mkdir(path.dirname(outputPath), { recursive: true });
    await writeFile(
      outputPath,
      `${JSON.stringify(report, null, 2)}\n`
    );
  }
  console.log(JSON.stringify(report, null, 2));
  if (!passed) process.exitCode = 1;
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

async function measureBlankCalibration(
  browser: import("@playwright/test").Browser
): Promise<RuntimeStatistics> {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1
  });
  try {
    await installRuntimeSampling(page);
    await page.goto("about:blank");
    await page.bringToFront();
    await beginRuntimeSampling(page);
    await page.waitForTimeout(CALIBRATION_DURATION_MS);
    const samples = await readRuntimeSamples(page);
    return runtimeStatistics(samples.frameIntervals);
  } finally {
    await page.close();
  }
}

async function setSimulationPaused(
  page: import("@playwright/test").Page,
  paused: boolean
): Promise<void> {
  const button = page.locator(
    '[data-testid="simulation-primary-control"]'
  );
  const expected = paused ? "true" : "false";
  if ((await button.getAttribute("aria-pressed")) !== expected) {
    await button.click();
  }
  await page.waitForFunction(
    ({ selector, value }) =>
      document
        .querySelector(selector)
        ?.getAttribute("aria-pressed") === value,
    {
      selector: '[data-testid="simulation-primary-control"]',
      value: expected
    }
  );
}

async function assertSimulationRunning(
  page: import("@playwright/test").Page
): Promise<void> {
  const pressed = await page
    .locator('[data-testid="simulation-primary-control"]')
    .getAttribute("aria-pressed");
  if (pressed !== "false") {
    throw new Error(
      "Runtime input sampling did not finish in the running state"
    );
  }
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function machineArtFromEnvironment():
  | "procedural"
  | "candidate-v0" {
  const value =
    process.env.FLUXLOOM_MACHINE_ART ?? "procedural";
  if (value !== "procedural" && value !== "candidate-v0") {
    throw new Error(
      "FLUXLOOM_MACHINE_ART must be procedural or candidate-v0"
    );
  }
  return value;
}

function extractorArtFromEnvironment():
  | "rotated-v0"
  | "turntable-v1"
  | "turntable-v2" {
  const value =
    process.env.FLUXLOOM_EXTRACTOR_ART ?? "rotated-v0";
  if (
    value !== "rotated-v0" &&
    value !== "turntable-v1" &&
    value !== "turntable-v2"
  ) {
    throw new Error(
      "FLUXLOOM_EXTRACTOR_ART must be rotated-v0, turntable-v1, or turntable-v2"
    );
  }
  return value;
}

function specialistArtFromEnvironment():
  | "rotated-v0"
  | "volumetric-v1" {
  const value =
    process.env.FLUXLOOM_SPECIALIST_ART ?? "volumetric-v1";
  if (
    value !== "rotated-v0" &&
    value !== "volumetric-v1"
  ) {
    throw new Error(
      "FLUXLOOM_SPECIALIST_ART must be rotated-v0 or volumetric-v1"
    );
  }
  return value;
}

function runtimeArtUrl(origin: string): string {
  const parameters = new URLSearchParams();
  if (MACHINE_ART === "candidate-v0") {
    parameters.set("machine-art", MACHINE_ART);
    if (EXTRACTOR_ART !== "rotated-v0") {
      parameters.set("extractor-art", EXTRACTOR_ART);
    }
  }
  parameters.set("specialist-art", SPECIALIST_ART);
  parameters.set("runtime-benchmark", "1");
  return `${origin}/?${parameters.toString()}`;
}
