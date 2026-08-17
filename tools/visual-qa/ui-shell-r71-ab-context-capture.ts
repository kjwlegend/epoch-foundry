import type { Browser, BrowserContextOptions } from "@playwright/test";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { installVisualFixture } from "./browser-fixture-storage";
import {
  type UiShellR71AbCaptureRecord,
  type UiShellR71AbContextId,
  type UiShellR71AbDefinition,
  type UiShellR71AbMode,
  uiShellR71AbQuery,
  uiShellR71AbSourceRole
} from "./ui-shell-r71-ab-capture-config";
import { settleUiShellR71AbPresentation } from
  "./ui-shell-r71-ab-capture-environment";
import {
  assertUiShellR71AbThreeStageState,
  readUiShellR71AbCheckpoint
} from "./ui-shell-r71-ab-checkpoint-state";
import {
  UI_SHELL_R71_AB_CAPTURE_FIXTURE,
  uiShellR71AbFixtureAuthority
} from "./ui-shell-r71-ab-fixture-authority";
import {
  assertNoUiShellAbPageFailures,
  observeUiShellAbPage
} from "./ui-shell-ab-page-journal";
import {
  assertUiShellR71AbFinalState,
  waitForUiShellR71AbReady
} from "./ui-shell-r71-ab-page-state";
import {
  installAndVerifyUiShellR71AbStabilityStyle,
  observeUiShellR71AbNeutralPointer
} from "./ui-shell-r71-ab-pointer-style";
import {
  assertUiShellR71AbThreeStageRender,
  readUiShellR71AbRenderStability
} from "./ui-shell-r71-ab-render-geometry";
import { composeUiShellR71AbScene } from
  "./ui-shell-r71-ab-scene-actions";
import type { UiShellR71AbContextStabilityEvidence } from
  "./ui-shell-r71-ab-stability-observations";

export type UiShellR71AbCaptureCore = Omit<
  UiShellR71AbCaptureRecord,
  "file" | "reproducibility"
>;

export interface UiShellR71AbContextCapture {
  readonly contextId: UiShellR71AbContextId;
  readonly outputPath: string;
  readonly warmSha256: string;
  readonly finalSha256: string;
  readonly capture: UiShellR71AbCaptureCore;
  readonly stability: UiShellR71AbContextStabilityEvidence;
}

export interface UiShellR71AbEmissionFilenames {
  readonly warm: string; readonly final: string;
}

export async function captureUiShellR71AbContext(
  browser: Browser,
  origin: string,
  outputRoot: string,
  mode: UiShellR71AbMode,
  definition: UiShellR71AbDefinition,
  contextId: UiShellR71AbContextId,
  emissionFilenames?: UiShellR71AbEmissionFilenames
): Promise<UiShellR71AbContextCapture> {
  const authority = uiShellR71AbFixtureAuthority();
  const contextOptions: BrowserContextOptions = {
    viewport: definition.viewport,
    deviceScaleFactor: definition.deviceScaleFactor,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce"
  };
  const context = await browser.newContext(contextOptions);
  const page = await context.newPage();
  await page.addInitScript({
    content: "globalThis.__name = function(value) { return value; };"
  });
  const journal = observeUiShellAbPage(page);
  try {
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      UI_SHELL_R71_AB_CAPTURE_FIXTURE.serialized,
      "ui-shell-r71-ab"
    );
    const query = uiShellR71AbQuery(mode);
    await page.goto(`${origin}${query}`);
    await waitForUiShellR71AbReady(page);
    const actionJournal = await composeUiShellR71AbScene(
      page,
      mode,
      definition
    );
    const afterActions = await readUiShellR71AbCheckpoint(
      page,
      authority,
      "afterActions"
    );
    const pointer = await observeUiShellR71AbNeutralPointer(
      page,
      authority
    );
    const styleInstall = await installAndVerifyUiShellR71AbStabilityStyle(
      page,
      authority
    );
    const beforeWarmBarrier = await settleUiShellR71AbPresentation(
      page,
      "beforeWarm"
    );
    const beforeWarm = await readUiShellR71AbCheckpoint(
      page,
      authority,
      "beforeWarm"
    );
    const beforeWarmRender = await readUiShellR71AbRenderStability(page);
    assertUiShellR71AbFinalState(
      mode,
      definition,
      beforeWarm.finalState
    );
    assertNoUiShellAbPageFailures(
      `${contextId}/${mode}/${definition.pairId}`,
      journal
    );
    invariant(
      journal.atlasRequests.length > 0,
      `${mode}/${definition.pairId}: atlas-v2 made no atlas request`
    );

    const outputPath = path.join(
      outputRoot,
      emissionFilenames?.final ?? definition.filename
    );
    const warmBytes = await page.screenshot({
      ...(emissionFilenames
        ? { path: path.join(outputRoot, emissionFilenames.warm) }
        : {}),
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });
    const afterWarm = await readUiShellR71AbCheckpoint(
      page,
      authority,
      "afterWarm"
    );
    const afterWarmRender = await readUiShellR71AbRenderStability(page);
    const betweenWarmFinalBarrier = await settleUiShellR71AbPresentation(
      page,
      "betweenWarmFinal"
    );
    await page.screenshot({
      path: outputPath,
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });
    const afterFinal = await readUiShellR71AbCheckpoint(
      page,
      authority,
      "afterFinal"
    );
    const afterFinalRender = await readUiShellR71AbRenderStability(page);
    const renderObservations = [
      beforeWarmRender,
      afterWarmRender,
      afterFinalRender
    ] as const;
    const threeStageFinalStateDigestSha256 =
      assertUiShellR71AbThreeStageState(
        beforeWarm,
        afterWarm,
        afterFinal
      );
    assertUiShellR71AbThreeStageRender(renderObservations);
    const finalBytes = await readFile(outputPath);
    const warmSha256 = sha256(warmBytes);
    const finalSha256 = sha256(finalBytes);
    invariant(
      warmSha256 === finalSha256,
      `${contextId}/${mode}/${definition.pairId}: warm/final raw PNG hashes differ`
    );
    assertNoUiShellAbPageFailures(
      `${contextId}/${mode}/${definition.pairId}`,
      journal
    );
    const stability: UiShellR71AbContextStabilityEvidence = {
      pointer,
      styleInstall,
      barriers: [beforeWarmBarrier, betweenWarmFinalBarrier],
      checkpoints: [
        afterActions.evidence,
        beforeWarm.evidence,
        afterWarm.evidence,
        afterFinal.evidence
      ],
      renderObservations,
      threeStageFinalStateDigestSha256
    };
    return {
      contextId,
      outputPath,
      warmSha256,
      finalSha256,
      stability,
      capture: {
        pairId: definition.pairId,
        mode,
        sourceRole: uiShellR71AbSourceRole(mode),
        sha256: finalSha256,
        query,
        viewport: definition.viewport,
        deviceScaleFactor: definition.deviceScaleFactor,
        physicalPixels: definition.viewport,
        intent: definition.intent,
        stratum: definition.stratum,
        fixture: authority,
        browser: `chromium ${browser.version()}`,
        actionJournal,
        finalState: beforeWarm.finalState,
        stability,
        atlasRequests: [...new Set(journal.atlasRequests)].sort(),
        pageErrors: [],
        consoleErrors: [],
        failedAtlasRequests: []
      }
    };
  } finally {
    await context.close();
  }
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
