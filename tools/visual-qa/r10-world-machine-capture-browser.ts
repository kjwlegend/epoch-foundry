import type { Browser, Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  applyExactCaptureZoom,
  assertRequestedArtLoaded,
  assertRequestedSpecialistArtLoaded,
  readCaptureMetadata
} from "./capture-browser-state";
import type { R10CapturePlan } from "./r10-world-machine-capture-config";
import { createVisualSceneFixture } from "./visual-scenarios";

export interface R10ProductionCaptureIdentity {
  readonly browser: string;
  readonly entrypointSha256: string;
  readonly distSha256: string;
}

export interface R10CaptureRecord {
  readonly id: string;
  readonly pairKey: string | null;
  readonly sceneId: string;
  readonly seed: number;
  readonly tick: number;
  readonly zoom: number;
  readonly deviceScaleFactor: number;
  readonly visionProfile: string;
  readonly blindTrack: string | null;
  readonly file: string;
  readonly sha256: string;
  readonly png: {
    readonly width: number;
    readonly height: number;
  };
  readonly fixture: {
    readonly saveSha256: string;
    readonly buildingCount: number;
    readonly itemCount: number;
  };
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
  readonly art: {
    readonly requestedMachineArt: string | null;
    readonly actualMachineArt: string | null;
    readonly requestedExtractorArt: string | null;
    readonly actualExtractorArt: string | null;
    readonly requestedSpecialistArt: string | null;
    readonly actualSpecialistArt: string | null;
    readonly fallback: string | null;
  };
  readonly production: R10ProductionCaptureIdentity;
  readonly runtimeErrors: {
    readonly page: readonly string[];
    readonly console: readonly string[];
    readonly request: readonly string[];
  };
}

const CURRENT_PRESENTATION_QUERY =
  "visual-qa=1&blind=1&visual-presentation=living-workshop-capture" +
  "&completion-assets=completion-v1&ui-shell=atlas-v2" +
  "&specialist-art=volumetric-v1";

export async function captureR10Plan(
  browser: Browser,
  origin: string,
  stagingRoot: string,
  captureRoot: string,
  plan: R10CapturePlan,
  production: R10ProductionCaptureIdentity
): Promise<R10CaptureRecord> {
  const fixture = createVisualSceneFixture(plan.sceneId, {
    seed: plan.seed
  });
  const context = await browser.newContext({
    viewport: { width: 1_440, height: 900 },
    deviceScaleFactor: plan.deviceScaleFactor,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce"
  });
  await context.addInitScript({
    content: "globalThis.__name = function(value) { return value; };"
  });

  try {
    const page = await context.newPage();
    if (plan.visionProfile === "achromatopsia") {
      const cdp = await context.newCDPSession(page);
      await cdp.send("Emulation.setEmulatedVisionDeficiency", {
        type: "achromatopsia"
      });
    }
    const errors = collectRuntimeErrors(page);
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      fixture.serialized,
      fixture.id
    );
    const focus = fixture.focusPosition
      ? `&focus=${encodeURIComponent(
          `${fixture.focusPosition.x},${fixture.focusPosition.y}`
        )}`
      : "";
    await page.goto(`${origin}/?${CURRENT_PRESENTATION_QUERY}${focus}`);
    await waitForR10Ready(page, plan.id, errors);

    const rendererArt = await assertRequestedArtLoaded(page);
    const specialistArt = await assertRequestedSpecialistArtLoaded(page);
    await applyExactCaptureZoom(page, plan.zoom);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise<void>((resolve) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => resolve())
        )
      );
    });

    const tick = Number(
      await page.locator("html").getAttribute("data-visual-qa-tick")
    );
    if (tick !== fixture.tick) {
      throw new Error(
        `${plan.id} loaded tick ${tick}, expected ${fixture.tick}`
      );
    }
    const metadata = await readCaptureMetadata(page);
    if (Math.abs(metadata.camera.zoom - plan.zoom) > 0.000_001) {
      throw new Error(
        `${plan.id} camera zoom ${metadata.camera.zoom}, expected ${plan.zoom}`
      );
    }
    assertNoRuntimeErrors(plan.id, errors);

    const absolutePath = path.join(captureRoot, plan.filename);
    await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });
    assertNoRuntimeErrors(plan.id, errors);
    const bytes = await readFile(absolutePath);
    const png = readPngDimensions(bytes, plan.id);
    const expectedPng = {
      width: 1_440 * plan.deviceScaleFactor,
      height: 900 * plan.deviceScaleFactor
    };
    if (
      png.width !== expectedPng.width ||
      png.height !== expectedPng.height
    ) {
      throw new Error(
        `${plan.id} PNG is ${png.width}x${png.height}, expected ${expectedPng.width}x${expectedPng.height}`
      );
    }

    return {
      id: plan.id,
      pairKey: plan.pairKey,
      sceneId: plan.sceneId,
      seed: plan.seed,
      tick,
      zoom: plan.zoom,
      deviceScaleFactor: plan.deviceScaleFactor,
      visionProfile: plan.visionProfile,
      blindTrack: plan.blindTrack,
      file: path.relative(stagingRoot, absolutePath).split(path.sep).join("/"),
      sha256: sha256(bytes),
      png,
      fixture: {
        saveSha256: sha256(Buffer.from(fixture.serialized, "utf8")),
        buildingCount: fixture.buildingCount,
        itemCount: fixture.itemCount
      },
      camera: metadata.camera,
      ui: metadata.ui,
      fontStatus: metadata.fontStatus,
      art: {
        ...rendererArt,
        requestedSpecialistArt:
          specialistArt.requestedSpecialistArt,
        actualSpecialistArt: specialistArt.actualSpecialistArt,
        fallback: rendererArt.fallback ?? specialistArt.fallback
      },
      production,
      runtimeErrors: errors
    };
  } finally {
    await context.close();
  }
}

async function waitForR10Ready(
  page: Page,
  captureId: string,
  errors: ReturnType<typeof collectRuntimeErrors>
): Promise<void> {
  try {
    await page.locator('canvas[data-world-ready="true"]').waitFor({
      state: "visible",
      timeout: 60_000
    });
    await page.waitForFunction(() => {
      const dataset = document.documentElement.dataset;
      return (
        dataset.visualQaReady === "true" &&
        dataset.visualQaPresentation === "living-workshop-capture" &&
        dataset.uiShellAtlasVariant === "atlas-v2" &&
        dataset.uiShellAtlas === "ready" &&
        dataset.machineCompletionArt === "ready" &&
        dataset.worldSurfaceArt === "ready" &&
        dataset.materialItemArt === "ready" &&
        dataset.machineCompletionFallback === undefined &&
        dataset.worldSurfaceFallback === undefined &&
        dataset.materialItemFallback === undefined &&
        document.querySelector(
          '.game-shell[data-hud-material="living-workshop-v1"]'
        ) !== null
      );
    }, undefined, { timeout: 60_000 });
    const paused = page.getByTestId("simulation-paused-status");
    if ((await paused.count()) !== 1 || !(await paused.isVisible())) {
      throw new Error("real paused status is not visible");
    }
    if ((await page.getByTestId("pause-menu").count()) !== 0) {
      throw new Error("pause menu is rendered in the evidence frame");
    }
  } catch (error) {
    throw new Error(
      `${captureId} did not become ready: ${[
        ...errors.page,
        ...errors.console,
        ...errors.request
      ].join(" | ") || "no runtime error recorded"}`,
      { cause: error }
    );
  }
}

function collectRuntimeErrors(page: Page): {
  page: string[];
  console: string[];
  request: string[];
} {
  const result = { page: [] as string[], console: [] as string[], request: [] as string[] };
  page.on("pageerror", (error) => result.page.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") result.console.push(message.text());
  });
  page.on("requestfailed", (request) =>
    result.request.push(
      `${request.method()} ${request.url()} ${request.failure()?.errorText ?? "failed"}`
    )
  );
  return result;
}

function assertNoRuntimeErrors(
  captureId: string,
  errors: ReturnType<typeof collectRuntimeErrors>
): void {
  const all = [...errors.page, ...errors.console, ...errors.request];
  if (all.length > 0) {
    throw new Error(`${captureId} runtime errors: ${all.join(" | ")}`);
  }
}

function readPngDimensions(
  bytes: Buffer,
  label: string
): { width: number; height: number } {
  if (
    bytes.length < 24 ||
    bytes.subarray(1, 4).toString("ascii") !== "PNG"
  ) {
    throw new Error(`${label} is not a PNG`);
  }
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20)
  };
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
