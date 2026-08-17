import type { Browser, Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  ACCESSIBILITY_CAPTURE_ENVIRONMENT,
  type AccessibilityCapturePlan
} from "./accessibility-capture-config";
import type {
  ContactSheetCapture
} from "./accessibility-contact-sheet";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  applyCaptureZoom,
  assertRequestedArtLoaded,
  readCaptureMetadata
} from "./capture-browser-state";
import { machineArtQuery } from "./visual-capture-config";
import { createVisualSceneFixture } from "./visual-scenarios";

export interface ProductionCaptureIdentity {
  readonly browser: string;
  readonly entrypointSha256: string;
}

export interface AccessibilityCaptureRecord {
  readonly id: string;
  readonly sceneId: string;
  readonly sceneVariantId: string;
  readonly file: string;
  readonly sha256: string;
  readonly productionBuild: true;
  readonly productionEntrypointSha256: string;
  readonly browser: string;
  readonly tick: number;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: number;
  readonly zoom: number;
  readonly profile: {
    readonly id: string;
    readonly visionDeficiency: string;
    readonly prefersContrast: string;
    readonly actualPrefersContrastMore: boolean;
  };
  readonly requestedArt: {
    readonly machine: string | null;
    readonly extractor: string | null;
  };
  readonly actualArt: {
    readonly machine: string | null;
    readonly extractor: string | null;
    readonly fallback: string | null;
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
}

export async function captureAccessibilityPlan(
  browser: Browser,
  origin: string,
  stagingRoot: string,
  captureRoot: string,
  plan: AccessibilityCapturePlan,
  production: ProductionCaptureIdentity
): Promise<{
  readonly record: AccessibilityCaptureRecord;
  readonly contactSheetInput: ContactSheetCapture;
}> {
  const environment = ACCESSIBILITY_CAPTURE_ENVIRONMENT;
  const fixture = createVisualSceneFixture(
    plan.sceneVariant.sceneId
  );
  const context = await browser.newContext({
    viewport: environment.viewport,
    deviceScaleFactor: environment.deviceScaleFactor,
    locale: environment.locale,
    colorScheme: environment.colorScheme,
    reducedMotion: environment.reducedMotion,
    contrast: plan.profile.prefersContrast
  });

  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setEmulatedVisionDeficiency", {
      type: plan.profile.visionDeficiency
    });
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
      `${origin}/?visual-qa=1&blind=1${focusQuery}${machineArtQuery(
        environment.machineArt,
        environment.extractorArt
      )}`
    );
    await page.locator("canvas").waitFor({ state: "visible" });
    await waitForReady(page, pageErrors, plan.id);
    const art = await assertRequestedArtLoaded(page);
    await applyCaptureZoom(page, plan.sceneVariant.zoom);
    const actualPrefersContrastMore = await page.evaluate(
      () => matchMedia("(prefers-contrast: more)").matches
    );
    if (
      actualPrefersContrastMore !==
      (plan.profile.prefersContrast === "more")
    ) {
      throw new Error(
        `${plan.id} prefers-contrast emulation did not match the requested profile`
      );
    }

    if (pageErrors.length > 0) {
      throw new Error(
        `${plan.id} page errors: ${pageErrors.join(" | ")}`
      );
    }

    const tick = Number(
      await page
        .locator("html")
        .getAttribute("data-visual-qa-tick")
    );
    if (tick !== fixture.tick) {
      throw new Error(
        `${plan.id} loaded tick ${tick}, expected ${fixture.tick}`
      );
    }

    const metadata = await readCaptureMetadata(page);
    if (
      Math.abs(
        metadata.camera.zoom - plan.sceneVariant.expectedZoom
      ) > 0.000_001
    ) {
      throw new Error(
        `${plan.id} camera zoom ${metadata.camera.zoom}, expected ${plan.sceneVariant.expectedZoom}`
      );
    }

    const absolutePath = path.join(captureRoot, plan.filename);
    await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });
    const bytes = await readFile(absolutePath);
    return {
      record: {
        id: plan.id,
        sceneId: fixture.id,
        sceneVariantId: plan.sceneVariant.id,
        file: path.relative(stagingRoot, absolutePath),
        sha256: createHash("sha256")
          .update(bytes)
          .digest("hex"),
        productionBuild: true,
        productionEntrypointSha256:
          production.entrypointSha256,
        browser: production.browser,
        tick,
        viewport: environment.viewport,
        deviceScaleFactor: environment.deviceScaleFactor,
        zoom: metadata.camera.zoom,
        profile: {
          id: plan.profile.id,
          visionDeficiency: plan.profile.visionDeficiency,
          prefersContrast: plan.profile.prefersContrast,
          actualPrefersContrastMore
        },
        requestedArt: {
          machine: art.requestedMachineArt,
          extractor: art.requestedExtractorArt
        },
        actualArt: {
          machine: art.actualMachineArt,
          extractor: art.actualExtractorArt,
          fallback: art.fallback
        },
        camera: metadata.camera,
        ui: metadata.ui,
        fontStatus: metadata.fontStatus
      },
      contactSheetInput: {
        sceneVariantId: plan.sceneVariant.id,
        profileId: plan.profile.id,
        profileLabel: plan.profile.label,
        absolutePath
      }
    };
  } finally {
    await context.close();
  }
}

async function waitForReady(
  page: Page,
  pageErrors: readonly string[],
  captureId: string
): Promise<void> {
  try {
    await page.waitForFunction(
      () =>
        document.documentElement.dataset.visualQaReady === "true"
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
      `${captureId} did not become ready: ${
        [
          ...pageErrors,
          ...fatalMessages.map((message) => `UI: ${message}`)
        ].join(" | ") || "no page error reported"
      }`,
      { cause: error }
    );
  }
}
