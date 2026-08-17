import type { Page } from "@playwright/test";
import {
  readInstalledVisualFixture
} from "./browser-fixture-storage";
import {
  readRendererArtStatus
} from "./capture-browser-state";
import type {
  LocalFlowDiagnosticCaptureEnvironment,
  LocalFlowDiagnosticCapturePlan
} from "./local-flow-diagnostic-capture-config";

export interface LocalFlowBrowserMedia {
  readonly contrastMore: boolean;
  readonly reducedMotion: boolean;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly fullPageSize: {
    readonly width: number;
    readonly height: number;
  };
}

export function isCandidateAtlasRequest(url: string): boolean {
  return /\/machine-candidate-atlas(?:-[^/?#]+)?\.png(?:[?#]|$)/.test(
    url
  );
}

export async function readLocalFlowBrowserMedia(
  page: Page
): Promise<LocalFlowBrowserMedia> {
  return page.evaluate(() => ({
    contrastMore: matchMedia(
      "(prefers-contrast: more)"
    ).matches,
    reducedMotion: matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches,
    viewport: {
      width: window.innerWidth,
      height: window.innerHeight
    },
    fullPageSize: {
      width: Math.max(
        document.documentElement.scrollWidth,
        document.body.scrollWidth
      ),
      height: Math.max(
        document.documentElement.scrollHeight,
        document.body.scrollHeight
      )
    }
  }));
}

export async function assertProceduralLocalFlowArt(
  page: Page,
  environment: LocalFlowDiagnosticCaptureEnvironment,
  candidateAtlasRequestCount: number,
  captureId: string
): Promise<void> {
  const art = await readRendererArtStatus(page);
  const expected = {
    requestedMachineArt: environment.machineArt,
    actualMachineArt: environment.machineArt,
    requestedExtractorArt: environment.extractorArt,
    actualExtractorArt: environment.extractorArt,
    fallback: null
  };
  if (JSON.stringify(art) !== JSON.stringify(expected)) {
    throw new Error(
      `${captureId} procedural art status mismatch: ${JSON.stringify(
        { expected, actual: art }
      )}`
    );
  }
  if (candidateAtlasRequestCount !== 0) {
    throw new Error(
      `${captureId} requested ${candidateAtlasRequestCount} candidate atlases`
    );
  }
}

export function assertLocalFlowProfileAndViewport(
  plan: LocalFlowDiagnosticCapturePlan,
  actual: LocalFlowBrowserMedia
): void {
  const expectedContrast =
    plan.profile.prefersContrast === "more";
  const expectedReducedMotion =
    plan.profile.reducedMotion === "reduce";
  if (actual.contrastMore !== expectedContrast) {
    throw new Error(
      `${plan.id} prefers-contrast matchMedia did not match the plan`
    );
  }
  if (actual.reducedMotion !== expectedReducedMotion) {
    throw new Error(
      `${plan.id} prefers-reduced-motion matchMedia did not match the plan`
    );
  }
  if (
    actual.viewport.width !== plan.surface.viewport.width ||
    actual.viewport.height !== plan.surface.viewport.height
  ) {
    throw new Error(
      `${plan.id} viewport mismatch: ${JSON.stringify(actual.viewport)}`
    );
  }
}

export async function requiredLocalFlowInstalledSave(
  page: Page,
  captureId: string
): Promise<string> {
  const serialized = await readInstalledVisualFixture(page);
  if (!serialized) {
    throw new Error(
      `${captureId} installed fixture is missing`
    );
  }
  return serialized;
}

export async function waitForLocalFlowCaptureReady(
  page: Page,
  pageErrors: readonly string[],
  captureId: string
): Promise<void> {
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
      `${captureId} did not become ready: ${
        [
          ...pageErrors,
          ...fatalMessages.map(
            (message) => `UI: ${message}`
          )
        ].join(" | ") || "no page error reported"
      }`,
      { cause: error }
    );
  }
}

export function assertNoLocalFlowBrowserErrors(
  captureId: string,
  consoleErrors: readonly string[],
  pageErrors: readonly string[]
): void {
  if (
    consoleErrors.length === 0 &&
    pageErrors.length === 0
  ) {
    return;
  }
  throw new Error(
    `${captureId} browser errors: ${[
      ...consoleErrors.map(
        (message) => `console: ${message}`
      ),
      ...pageErrors.map((message) => `page: ${message}`)
    ].join(" | ")}`
  );
}
