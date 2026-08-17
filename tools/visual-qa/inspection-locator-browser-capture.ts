import type { Browser } from "@playwright/test";
import path from "node:path";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  applyExactCaptureZoom,
  readCaptureMetadata,
  readRendererArtStatus
} from "./capture-browser-state";
import type {
  InspectionLocatorCapturePlan
} from "./inspection-locator-capture-config";
import {
  assertLocatorPngDimensions,
  assertCurrentLocatorFixture,
  locatorSha256,
  observeInspectionLocatorBrowserIssues,
  requiredInitialSelection
} from "./inspection-locator-browser-guards";
import {
  createInspectionLocatorCaptureResult,
  type InspectionLocatorCaptureResult
} from "./inspection-locator-capture-result";
import {
  activateInspectionLocator,
  assertInspectionLocatorAuthority,
  readInspectionLocatorAuthority
} from "./inspection-locator-page-state";
import {
  assertLocalFlowProfileAndViewport,
  assertNoLocalFlowBrowserErrors,
  assertProceduralLocalFlowArt,
  readLocalFlowBrowserMedia,
  requiredLocalFlowInstalledSave,
  waitForLocalFlowCaptureReady
} from "./local-flow-diagnostic-browser-readiness";
import {
  LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT
} from "./local-flow-diagnostic-capture-config";
import type {
  LocalFlowProductionCaptureIdentity
} from "./local-flow-diagnostic-browser-capture";
import type {
  LocalFlowDiagnosticFixture
} from "./local-flow-diagnostic-fixtures";
import {
  assertLocalFlowDiagnosticAuthority,
  readLocalFlowDiagnosticAuthority,
  waitForLocalFlowDiagnostic
} from "./local-flow-diagnostic-page-state";
import { machineArtQuery } from "./visual-capture-config";

export async function captureInspectionLocatorPlan(
  browser: Browser,
  origin: string,
  stagingRoot: string,
  captureRoot: string,
  plan: InspectionLocatorCapturePlan,
  fixture: LocalFlowDiagnosticFixture,
  production: LocalFlowProductionCaptureIdentity
): Promise<InspectionLocatorCaptureResult> {
  if (plan.fixture.id !== fixture.id) {
    throw new Error(
      `${plan.id} received fixture ${fixture.id}`
    );
  }
  const environment =
    LOCAL_FLOW_DIAGNOSTIC_CAPTURE_ENVIRONMENT;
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
    const issues =
      observeInspectionLocatorBrowserIssues(page);

    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      fixture.serialized,
      `inspection-locator-${fixture.id}`
    );
    const installedBeforeNavigation =
      await requiredLocalFlowInstalledSave(page, plan.id);
    assertCurrentLocatorFixture(
      installedBeforeNavigation,
      plan.id
    );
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
      issues.pageErrors,
      plan.id
    );
    await waitForLocalFlowDiagnostic(page);
    await page.evaluate(() => document.fonts.ready);
    await assertProceduralLocalFlowArt(
      page,
      environment,
      issues.candidateAtlasRequestCount(),
      plan.id
    );

    const installedSaveBefore =
      await requiredLocalFlowInstalledSave(page, plan.id);
    const installedSaveSha256Before = locatorSha256(
      installedSaveBefore
    );
    const selectedPositionBeforeActivation =
      await requiredInitialSelection(
        page,
        fixture.focusPosition,
        plan.id
      );

    await applyExactCaptureZoom(page, 0.5);
    await waitForLocalFlowDiagnostic(page);
    const diagnosticAuthority =
      await readLocalFlowDiagnosticAuthority(page);
    assertLocalFlowDiagnosticAuthority(
      fixture,
      diagnosticAuthority,
      plan.id
    );
    await activateInspectionLocator(page, plan);
    const authorityBeforeScreenshot =
      await readInspectionLocatorAuthority(page);
    assertInspectionLocatorAuthority(
      plan,
      authorityBeforeScreenshot
    );

    const metadata = await readCaptureMetadata(page);
    if (
      Math.abs(metadata.camera.zoom - 0.5) > 0.000_001 ||
      metadata.ui.inspectorOpen
    ) {
      throw new Error(
        `${plan.id} did not preserve zoom 0.5 with the large inspector closed`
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
      issues.consoleErrors,
      issues.pageErrors
    );

    const absolutePath = path.join(
      captureRoot,
      plan.filename
    );
    const screenshot = await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      fullPage: false,
      scale: "device"
    });
    assertLocatorPngDimensions(
      screenshot,
      plan.surface.viewport.width,
      plan.surface.viewport.height,
      plan.id
    );
    const authorityAfterScreenshot =
      await readInspectionLocatorAuthority(page);
    assertInspectionLocatorAuthority(
      plan,
      authorityAfterScreenshot
    );
    if (
      JSON.stringify(authorityAfterScreenshot) !==
      JSON.stringify(authorityBeforeScreenshot)
    ) {
      throw new Error(
        `${plan.id} locator authority changed during screenshot`
      );
    }
    const installedSaveAfter =
      await requiredLocalFlowInstalledSave(page, plan.id);
    const installedSaveSha256After = locatorSha256(
      installedSaveAfter
    );
    if (
      installedSaveSha256After !==
        installedSaveSha256Before ||
      installedSaveSha256After !== fixture.saveSha256
    ) {
      throw new Error(
        `${plan.id} locator activation changed its current-schema fixture`
      );
    }
    assertNoLocalFlowBrowserErrors(
      plan.id,
      issues.consoleErrors,
      issues.pageErrors
    );
    await assertProceduralLocalFlowArt(
      page,
      environment,
      issues.candidateAtlasRequestCount(),
      plan.id
    );

    const art = await readRendererArtStatus(page);
    const screenshotSha256 = locatorSha256(screenshot);
    const candidateAtlasRequestCount =
      issues.candidateAtlasRequestCount();
    return createInspectionLocatorCaptureResult({
      stagingRoot,
      absolutePath,
      plan,
      fixture,
      production,
      screenshotSha256,
      tick,
      selectedPositionBeforeActivation,
      media,
      art,
      candidateAtlasRequestCount,
      diagnosticAuthority,
      authorityBeforeScreenshot,
      authorityAfterScreenshot,
      installedSaveSha256Before,
      installedSaveSha256After,
      consoleErrors: issues.consoleErrors,
      pageErrors: issues.pageErrors,
      fontStatus: metadata.fontStatus
    });
  } finally {
    await context.close();
  }
}
