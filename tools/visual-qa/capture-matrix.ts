import { chromium } from "@playwright/test";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import os from "node:os";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  createVisualSceneFixture
} from "./visual-scenarios";
import {
  applyCaptureZoom,
  assertRequestedArtLoaded,
  assertRequestedSpecialistArtLoaded,
  readCaptureMetadata
} from "./capture-browser-state";
import {
  visualSceneIdsFromEnvironment
} from "./capture-scene-selection";
import {
  capturePresentationFromEnvironment,
  captureVariantsForPresentation,
  extractorArtFromEnvironment,
  machineArtFromEnvironment,
  machineArtQuery,
  specialistArtFromEnvironment
} from "./visual-capture-config";

const ROUND_ID =
  process.env.FLUXLOOM_VISUAL_ROUND ?? "round-000-baseline";
const OUTPUT_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  ROUND_ID
);
const CAPTURE_ROOT = path.join(OUTPUT_ROOT, "captures");
const MACHINE_ART = machineArtFromEnvironment();
const EXTRACTOR_ART = extractorArtFromEnvironment();
const SCENE_IDS = visualSceneIdsFromEnvironment();
const UI_PRESENTATION = capturePresentationFromEnvironment();
const CAPTURE_VARIANTS = captureVariantsForPresentation(
  UI_PRESENTATION
);
const SPECIALIST_ART =
  UI_PRESENTATION === "living-workshop-capture"
    ? "volumetric-v1"
    : specialistArtFromEnvironment();
const CURRENT_PRODUCTION_QUERY =
  UI_PRESENTATION === "living-workshop-capture"
    ? "&completion-assets=completion-v1&ui-shell=atlas-v2"
    : "";

await rm(OUTPUT_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });

const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});
const browserVersion = browser.version();

const captures: Array<{
  readonly sceneId: string;
  readonly variantId: string;
  readonly file: string;
  readonly sha256: string;
  readonly tick: number;
  readonly viewport: { readonly width: number; readonly height: number };
  readonly deviceScaleFactor: number;
  readonly buildingCount: number;
  readonly itemCount: number;
  readonly camera: {
    readonly zoom: number;
    readonly worldX: number;
    readonly worldY: number;
  };
  readonly ui: {
    readonly inspectorOpen: boolean;
    readonly technologyVisible: boolean;
    readonly missionVisible: boolean;
  };
  readonly fontStatus: string;
  readonly presentation: CapturePresentationTruth;
  readonly captureDurationMs: number;
}> = [];

try {
  for (const sceneId of SCENE_IDS) {
    const fixture = createVisualSceneFixture(sceneId);
    for (const variant of CAPTURE_VARIANTS) {
      const context = await browser.newContext({
        viewport: variant.viewport,
        deviceScaleFactor: variant.deviceScaleFactor,
        locale: "zh-CN",
        colorScheme: "dark",
        reducedMotion: "reduce"
      });
      await context.addInitScript({
        content:
          "globalThis.__name = function(value) { return value; };"
      });
      const page = await context.newPage();
      const pageErrors: string[] = [];
      page.on("pageerror", (error) =>
        pageErrors.push(error.message)
      );

      await page.goto(`${origin}/fixture`);
      await installVisualFixture(
        page,
        fixture.serialized,
        fixture.id
      );
      const focusQuery = fixture.focusPosition
        ? `&focus=${encodeURIComponent(
            `${fixture.focusPosition.x},${fixture.focusPosition.y}`
          )}`
        : "";
      await page.goto(
        `${origin}/?visual-qa=1&blind=1&visual-presentation=${UI_PRESENTATION}${CURRENT_PRODUCTION_QUERY}${focusQuery}${machineArtQuery(MACHINE_ART, EXTRACTOR_ART, SPECIALIST_ART)}`
      );
      await page
        .locator('canvas[data-world-ready="true"]')
        .waitFor({ state: "visible" });
      try {
        await page.waitForFunction(
          () =>
            document.documentElement.dataset.visualQaReady ===
            "true"
        );
        await page.waitForFunction(
          () =>
            document.querySelector("canvas")?.dataset.worldReady ===
            "true"
        );
      } catch (error) {
        const fatalMessages = await page
          .getByRole("alert")
          .allTextContents();
        throw new Error(
          `${fixture.id}/${variant.id} did not become ready: ${
            [
              ...pageErrors,
              ...fatalMessages.map((message) => `UI: ${message}`)
            ].join(" | ") || "no page error reported"
          }`,
          { cause: error }
        );
      }
      await assertRequestedArtLoaded(page);
      if (UI_PRESENTATION === "living-workshop-capture") {
        await assertRequestedSpecialistArtLoaded(page);
        await waitForLivingWorkshopCapture(page);
      }
      const presentation = await page
        .locator("html")
        .getAttribute("data-visual-qa-presentation");
      if (presentation !== UI_PRESENTATION) {
        throw new Error(
          `${fixture.id}/${variant.id} loaded presentation ${String(
            presentation
          )}, expected ${UI_PRESENTATION}`
        );
      }
      const capturedTick = await page
        .locator("html")
        .getAttribute("data-visual-qa-tick");
      if (capturedTick !== String(fixture.tick)) {
        throw new Error(
          `${fixture.id}/${variant.id} reported tick ${String(
            capturedTick
          )}, expected fixture tick ${fixture.tick}`
        );
      }
      const pausedStatus = page.getByTestId(
        "simulation-paused-status"
      );
      if (
        (await pausedStatus.count()) !== 1 ||
        !(await pausedStatus.isVisible())
      ) {
        throw new Error(
          `${fixture.id}/${variant.id} hid the real paused simulation state in ${UI_PRESENTATION}`
        );
      }
      if ((await page.getByTestId("pause-menu").count()) !== 0) {
        throw new Error(
          `${fixture.id}/${variant.id} rendered the pause menu in ${UI_PRESENTATION}`
        );
      }
      await applyCaptureZoom(page, variant.zoom);
      if (pageErrors.length > 0) {
        throw new Error(
          `${fixture.id}/${variant.id} page errors: ${pageErrors.join(
            " | "
          )}`
        );
      }

      const filename = `${fixture.id}--${variant.id}.png`;
      const absolutePath = path.join(CAPTURE_ROOT, filename);
      const captureStartedAt = performance.now();
      await page.screenshot({
        path: absolutePath,
        animations: "disabled",
        caret: "hide",
        scale: "device"
      });
      const bytes = await readFile(absolutePath);
      const tick = Number(
        await page
          .locator("html")
          .getAttribute("data-visual-qa-tick")
      );
      const metadata = await readCaptureMetadata(page);
      const presentationTruth = await readCapturePresentationTruth(
        page,
        UI_PRESENTATION
      );
      captures.push({
        sceneId: fixture.id,
        variantId: variant.id,
        file: path.relative(OUTPUT_ROOT, absolutePath),
        sha256: createHash("sha256").update(bytes).digest("hex"),
        tick,
        viewport: variant.viewport,
        deviceScaleFactor: variant.deviceScaleFactor,
        buildingCount: fixture.buildingCount,
        itemCount: fixture.itemCount,
        ...metadata,
        presentation: presentationTruth,
        captureDurationMs: Math.round(
          (performance.now() - captureStartedAt) * 100
        ) / 100
      });
      await context.close();
    }
  }
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

const manifest = {
  schemaVersion: 1,
  roundId: ROUND_ID,
  build: {
    production: true,
    contentVersion: SIMULATION_CONTENT.contentVersion,
    rulesetVersion: SIMULATION_CONTENT.rulesetVersion,
    browser: `chromium ${browserVersion}`,
    operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: true,
    quality: "high",
    captureMode: "static-deterministic",
    uiPresentation: UI_PRESENTATION,
    sourceIdentityHidden: true,
    worldRenderer: "pixi",
    machineArt: MACHINE_ART,
    extractorArt: EXTRACTOR_ART,
    specialistArt: SPECIALIST_ART,
    currentProductionAssetsRequested:
      UI_PRESENTATION === "living-workshop-capture"
  },
  scenes: SCENE_IDS.map((sceneId) => {
    const fixture = createVisualSceneFixture(sceneId);
    return {
      id: fixture.id,
      title: fixture.title,
      purpose: fixture.purpose,
      seed: fixture.seed,
      tick: fixture.tick,
      focusPosition: fixture.focusPosition
    };
  }),
  captures
};

await writeFile(
  path.join(OUTPUT_ROOT, "capture-manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
);

interface CapturePresentationTruth {
  readonly mode: string | null;
  readonly hudMaterial: string | null;
  readonly pauseMenuRendered: boolean;
  readonly pausedStatusVisible: boolean;
  readonly telemetryRendered: boolean;
  readonly materialPouchRendered: boolean;
  readonly completionAssetsReady: boolean;
}

async function waitForLivingWorkshopCapture(
  page: import("@playwright/test").Page
): Promise<void> {
  await page.waitForFunction(() => {
    const dataset = document.documentElement.dataset;
    return (
      document.querySelector(
        '.game-shell[data-hud-material="living-workshop-v1"]'
      ) !== null &&
      dataset.uiShellAtlasVariant === "atlas-v2" &&
      dataset.uiShellAtlas === "ready" &&
      dataset.machineCompletionRequested === "completion-v1" &&
      dataset.machineCompletionArt === "ready" &&
      dataset.worldSurfaceRequested === "completion-v1" &&
      dataset.worldSurfaceArt === "ready" &&
      dataset.materialItemRequested === "completion-v1" &&
      dataset.materialItemArt === "ready" &&
      dataset.machineCompletionFallback === undefined &&
      dataset.worldSurfaceFallback === undefined &&
      dataset.materialItemFallback === undefined
    );
  }, undefined, { timeout: 60_000 });
}

async function readCapturePresentationTruth(
  page: import("@playwright/test").Page,
  expectedMode: string
): Promise<CapturePresentationTruth> {
  const truth = await page.evaluate(() => {
    const visible = (element: Element | null): boolean => {
      if (!(element instanceof HTMLElement)) return false;
      const style = getComputedStyle(element);
      const bounds = element.getBoundingClientRect();
      return (
        style.display !== "none" &&
        style.visibility !== "hidden" &&
        Number(style.opacity) > 0 &&
        bounds.width > 0 &&
        bounds.height > 0
      );
    };
    const dataset = document.documentElement.dataset;
    const gameShell = document.querySelector<HTMLElement>(
      ".game-shell"
    );
    return {
      mode: dataset.visualQaPresentation ?? null,
      hudMaterial: gameShell?.dataset.hudMaterial ?? null,
      pauseMenuRendered:
        document.querySelector('[data-testid="pause-menu"]') !==
        null,
      pausedStatusVisible: visible(
        document.querySelector(
          '[data-testid="simulation-paused-status"]'
        )
      ),
      telemetryRendered:
        document.querySelector(".telemetry") !== null,
      materialPouchRendered:
        document.querySelector(".material-pouch") !== null,
      completionAssetsReady:
        dataset.uiShellAtlasVariant === "atlas-v2" &&
        dataset.uiShellAtlas === "ready" &&
        dataset.machineCompletionArt === "ready" &&
        dataset.worldSurfaceArt === "ready" &&
        dataset.materialItemArt === "ready"
    };
  });
  if (
    truth.mode !== expectedMode ||
    truth.pauseMenuRendered ||
    !truth.pausedStatusVisible
  ) {
    throw new Error(
      `Capture presentation truth failed: ${JSON.stringify(truth)}`
    );
  }
  if (
    expectedMode === "living-workshop-capture" &&
    (
      truth.hudMaterial !== "living-workshop-v1" ||
      truth.telemetryRendered ||
      truth.materialPouchRendered ||
      !truth.completionAssetsReady
    )
  ) {
    throw new Error(
      `Living-workshop capture loaded a stale UI or asset set: ${JSON.stringify(truth)}`
    );
  }
  return truth;
}

console.log(
  JSON.stringify(
    {
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      captures: captures.length,
      uniqueTicks: [...new Set(captures.map((item) => item.tick))]
    },
    null,
    2
  )
);
