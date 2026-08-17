import type { Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  assertLocalFlowProfileAndViewport,
  assertNoLocalFlowBrowserErrors,
  assertProceduralLocalFlowArt,
  isCandidateAtlasRequest,
  readLocalFlowBrowserMedia,
  requiredLocalFlowInstalledSave,
  waitForLocalFlowCaptureReady
} from "./local-flow-diagnostic-browser-readiness";
import {
  applyExactCaptureZoom,
  readCaptureMetadata,
  readRendererArtStatus
} from "./capture-browser-state";
import type {
  LocalFlowDiagnosticCaptureEnvironment,
  LocalFlowDiagnosticCapturePlan
} from "./local-flow-diagnostic-capture-config";
import type { LocalFlowDiagnosticCaptureRecord } from "./local-flow-diagnostic-capture-record";
import type { LocalFlowDiagnosticFixture } from "./local-flow-diagnostic-fixtures";
import {
  assertLocalFlowDiagnosticAuthority,
  readLocalFlowDiagnosticAuthority,
  waitForLocalFlowDiagnostic
} from "./local-flow-diagnostic-page-state";
import type { LocalFlowDiagnosticContactSheetCapture } from "./local-flow-diagnostic-contact-sheet";
import { machineArtQuery } from "./visual-capture-config";

export interface LocalFlowProductionCaptureIdentity {
  readonly browser: string;
  readonly entrypointSha256: string;
  readonly buildSha256: string;
}

export async function captureLocalFlowDiagnosticPlan(
  browser: Browser,
  origin: string,
  stagingRoot: string,
  captureRoot: string,
  plan: LocalFlowDiagnosticCapturePlan,
  fixture: LocalFlowDiagnosticFixture,
  production: LocalFlowProductionCaptureIdentity,
  environment: LocalFlowDiagnosticCaptureEnvironment
): Promise<{
  readonly record: LocalFlowDiagnosticCaptureRecord;
  readonly contactSheetInput: LocalFlowDiagnosticContactSheetCapture;
}> {
  if (plan.fixture.id !== fixture.id) {
    throw new Error(
      `${plan.id} received fixture ${fixture.id}`
    );
  }
  const context = await browser.newContext({
    viewport: plan.surface.viewport,
    deviceScaleFactor: environment.deviceScaleFactor,
    locale: environment.locale,
    colorScheme: environment.colorScheme,
    reducedMotion: plan.profile.reducedMotion,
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
      if (isCandidateAtlasRequest(request.url())) {
        candidateAtlasRequestCount += 1;
      }
    });
    page.on("console", (message) => {
      if (message.type() === "error") {
        consoleErrors.push(message.text());
      }
    });
    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });

    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      fixture.serialized,
      `local-flow-${fixture.id}`
    );
    const installedBeforeNavigation =
      await requiredLocalFlowInstalledSave(page, plan.id);
    if (installedBeforeNavigation !== fixture.serialized) {
      throw new Error(
        `${plan.id} fixture storage read-back is not canonical`
      );
    }
    const focus = encodeURIComponent(
      `${fixture.focusPosition.x},${fixture.focusPosition.y}`
    );
    await page.goto(
      `${origin}/?visual-qa=1&blind=1&focus=${focus}${machineArtQuery(
        environment.machineArt,
        environment.extractorArt
      )}`
    );
    await waitForLocalFlowCaptureReady(
      page,
      pageErrors,
      plan.id
    );
    await waitForLocalFlowDiagnostic(page);
    await page.evaluate(() => document.fonts.ready);
    await assertProceduralLocalFlowArt(
      page,
      environment,
      candidateAtlasRequestCount,
      plan.id
    );

    const installedSaveBefore =
      await requiredLocalFlowInstalledSave(page, plan.id);
    const installedSaveSha256Before = sha256(
      installedSaveBefore
    );
    await applyExactCaptureZoom(
      page,
      plan.surface.expectedZoom
    );
    await waitForLocalFlowDiagnostic(page);

    const authorityBeforeScreenshot =
      await readLocalFlowDiagnosticAuthority(page);
    assertLocalFlowDiagnosticAuthority(
      fixture,
      authorityBeforeScreenshot,
      plan.id
    );
    const metadata = await readCaptureMetadata(page);
    if (
      Math.abs(
        metadata.camera.zoom - plan.surface.expectedZoom
      ) > 0.000_001
    ) {
      throw new Error(
        `${plan.id} camera zoom ${metadata.camera.zoom}, expected ${plan.surface.expectedZoom}`
      );
    }
    const media = await readLocalFlowBrowserMedia(page);
    assertLocalFlowProfileAndViewport(plan, media);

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
    assertNoLocalFlowBrowserErrors(
      plan.id,
      consoleErrors,
      pageErrors
    );

    const absolutePath = path.join(
      captureRoot,
      plan.filename
    );
    await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      fullPage: true,
      scale: "device"
    });

    const authorityAfterScreenshot =
      await readLocalFlowDiagnosticAuthority(page);
    assertLocalFlowDiagnosticAuthority(
      fixture,
      authorityAfterScreenshot,
      plan.id
    );
    if (
      JSON.stringify(authorityAfterScreenshot) !==
      JSON.stringify(authorityBeforeScreenshot)
    ) {
      throw new Error(
        `${plan.id} local-flow DOM authority changed during screenshot capture`
      );
    }
    const installedSaveAfter =
      await requiredLocalFlowInstalledSave(page, plan.id);
    const installedSaveSha256After = sha256(
      installedSaveAfter
    );
    if (
      installedSaveSha256After !==
        installedSaveSha256Before ||
      installedSaveSha256After !== fixture.saveSha256
    ) {
      throw new Error(
        `${plan.id} capture changed the installed current-schema fixture`
      );
    }
    assertNoLocalFlowBrowserErrors(
      plan.id,
      consoleErrors,
      pageErrors
    );
    await assertProceduralLocalFlowArt(
      page,
      environment,
      candidateAtlasRequestCount,
      plan.id
    );

    const art = await readRendererArtStatus(page);
    const screenshotSha256 = sha256(
      await readFile(absolutePath)
    );
    return {
      record: {
        id: plan.id,
        stateId: fixture.id,
        stateLabel: fixture.label,
        surfaceId: plan.surface.id,
        file: path.relative(stagingRoot, absolutePath),
        sha256: screenshotSha256,
        productionBuild: true,
        productionEntrypointSha256:
          production.entrypointSha256,
        productionBuildSha256: production.buildSha256,
        browser: production.browser,
        fixtureSaveSha256: fixture.saveSha256,
        seed: fixture.seed,
        tick,
        focusPosition: { ...fixture.focusPosition },
        viewport: plan.surface.viewport,
        fullPage: true,
        fullPageSize: media.fullPageSize,
        deviceScaleFactor: environment.deviceScaleFactor,
        zoom: metadata.camera.zoom,
        profile: {
          id: plan.profile.id,
          visionDeficiency:
            plan.profile.visionDeficiency,
          prefersContrast: plan.profile.prefersContrast,
          reducedMotion: plan.profile.reducedMotion,
          actualPrefersContrastMore:
            media.contrastMore,
          actualPrefersReducedMotion:
            media.reducedMotion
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
        authorityBeforeScreenshot,
        authorityAfterScreenshot,
        installedSaveSha256Before,
        installedSaveSha256After,
        consoleErrors,
        pageErrors,
        fontStatus: metadata.fontStatus
      },
      contactSheetInput: {
        stateId: fixture.id,
        stateLabel: fixture.label,
        surfaceId: plan.surface.id,
        profileId: plan.profile.id,
        profileLabel: plan.profile.label,
        absolutePath
      }
    };
  } finally {
    await context.close();
  }
}

function sha256(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}
