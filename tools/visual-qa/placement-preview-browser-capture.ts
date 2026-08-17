import type { Browser, Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import {
  type ContactSheetCapture
} from "./placement-preview-contact-sheet";
import {
  assertPlacementPreviewArtStatus,
  type PlacementPreviewCaptureEnvironment,
  type PlacementPreviewCapturePlan
} from "./placement-preview-capture-config";
import type {
  PlacementPreviewFixture
} from "./placement-preview-fixture";
import type {
  PlacementPreviewCaptureRecord
} from "./placement-preview-capture-record";
import {
  assertPlacementPreviewAuthority,
  establishPlacementPreviewState,
  readPlacementPreviewAuthority
} from "./placement-preview-page-state";
import {
  installVisualFixture,
  readInstalledVisualFixture
} from "./browser-fixture-storage";
import {
  applyCaptureZoom,
  readCaptureMetadata,
  readRendererArtStatus
} from "./capture-browser-state";
import { machineArtQuery } from "./visual-capture-config";

export interface ProductionCaptureIdentity {
  readonly browser: string;
  readonly entrypointSha256: string;
}

export async function capturePlacementPreviewPlan(
  browser: Browser,
  origin: string,
  stagingRoot: string,
  captureRoot: string,
  plan: PlacementPreviewCapturePlan,
  fixture: PlacementPreviewFixture,
  production: ProductionCaptureIdentity,
  environment: PlacementPreviewCaptureEnvironment
): Promise<{
  readonly record: PlacementPreviewCaptureRecord;
  readonly contactSheetInput: ContactSheetCapture;
}> {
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
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    let candidateAtlasRequestCount = 0;
    page.on("request", (request) => {
      if (request.url().includes("machine-candidate-atlas")) {
        candidateAtlasRequestCount += 1;
      }
    });
    page.on("console", (message) => {
      if (message.type() !== "error") return;
      consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) =>
      pageErrors.push(error.message)
    );

    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      fixture.serialized,
      fixture.id
    );
    await page.goto(
      `${origin}/?visual-qa=1${machineArtQuery(
        environment.machineArt,
        environment.extractorArt
      )}`
    );
    await waitForReady(page, pageErrors, plan.id);
    await page.evaluate(() => document.fonts.ready);
    const art = await readRendererArtStatus(page);
    assertPlacementPreviewArtStatus(art, environment, plan.id);
    if (
      environment.artMode === "procedural" &&
      candidateAtlasRequestCount !== 0
    ) {
      throw new Error(
        `${plan.id} procedural capture requested ${candidateAtlasRequestCount} candidate atlases`
      );
    }
    const initialSave = await requiredInstalledSave(page, plan.id);
    const saveSha256Before = sha256(initialSave);

    await applyCaptureZoom(page, plan.zoom.control);
    await establishPlacementPreviewState(page, plan.state);
    const authorityBeforeScreenshot =
      await readPlacementPreviewAuthority(
        page,
        plan.state
      );
    assertPlacementPreviewAuthority(
      plan.state,
      authorityBeforeScreenshot,
      plan.id
    );

    const metadata = await readCaptureMetadata(page);
    if (
      Math.abs(metadata.camera.zoom - plan.zoom.expectedZoom) >
      0.000_001
    ) {
      throw new Error(
        `${plan.id} camera zoom ${metadata.camera.zoom}, expected ${plan.zoom.expectedZoom}`
      );
    }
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
    assertNoBrowserErrors(plan.id, consoleErrors, pageErrors);

    const absolutePath = path.join(captureRoot, plan.filename);
    await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });

    const authorityAfterScreenshot =
      await readPlacementPreviewAuthority(
        page,
        plan.state
      );
    assertPlacementPreviewAuthority(
      plan.state,
      authorityAfterScreenshot,
      plan.id
    );
    if (
      JSON.stringify(authorityAfterScreenshot) !==
      JSON.stringify(authorityBeforeScreenshot)
    ) {
      throw new Error(
        `${plan.id} DOM authority changed during screenshot capture`
      );
    }
    const finalSave = await requiredInstalledSave(page, plan.id);
    const saveSha256After = sha256(finalSave);
    if (saveSha256After !== saveSha256Before) {
      throw new Error(
        `${plan.id} hover/tool setup changed the installed save`
      );
    }
    assertNoBrowserErrors(plan.id, consoleErrors, pageErrors);

    const bytes = await readFile(absolutePath);
    const screenshotSha256 = sha256(bytes);
    return {
      record: {
        id: plan.id,
        stateId: plan.state.id,
        stateLabel: plan.state.label,
        zoomId: plan.zoom.id,
        file: path.relative(stagingRoot, absolutePath),
        sha256: screenshotSha256,
        productionBuild: true,
        productionEntrypointSha256:
          production.entrypointSha256,
        browser: production.browser,
        seed: fixture.seed,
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
        candidateAtlasRequestCount,
        target:
          plan.state.authority === "placement-preview"
            ? plan.state.position
            : null,
        authorityBeforeScreenshot,
        authorityAfterScreenshot,
        saveSha256Before,
        saveSha256After,
        consoleErrors,
        pageErrors,
        fontStatus: metadata.fontStatus
      },
      contactSheetInput: {
        stateId: plan.state.id,
        stateLabel: plan.state.label,
        zoomId: plan.zoom.id,
        profileId: plan.profile.id,
        profileLabel: plan.profile.label,
        absolutePath
      }
    };
  } finally {
    await context.close();
  }
}

async function requiredInstalledSave(
  page: Page,
  captureId: string
): Promise<string> {
  const serialized = await readInstalledVisualFixture(page);
  if (!serialized) {
    throw new Error(`${captureId} installed fixture is missing`);
  }
  return serialized;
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

function assertNoBrowserErrors(
  captureId: string,
  consoleErrors: readonly string[],
  pageErrors: readonly string[]
): void {
  if (consoleErrors.length === 0 && pageErrors.length === 0) {
    return;
  }
  throw new Error(
    `${captureId} browser errors: ${[
      ...consoleErrors.map((message) => `console: ${message}`),
      ...pageErrors.map((message) => `page: ${message}`)
    ].join(" | ")}`
  );
}

function sha256(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}
