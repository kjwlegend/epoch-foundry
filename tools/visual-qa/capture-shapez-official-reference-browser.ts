import type { Browser } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  findOfficialMainCanvasIndex,
  inspectOfficialCanvases,
  OFFICIAL_VIEWPORT
} from "./capture-shapez-official-reference-canvas";
import { captureOfficialMotion } from "./capture-shapez-official-reference-motion";
import {
  capturePublicUiSnapshot,
  OfficialPublicUiReadinessError,
  selectSimplifiedChineseAndStart,
  waitForOfficialPublicUiReady
} from "./capture-shapez-official-reference-public-ui";
import { buildOfficialExtractionScene } from "./capture-shapez-official-reference-scene";
import type {
  OfficialBrowserCapture,
  PublicUiReadinessEvidence
} from "./capture-shapez-official-reference-types";

export async function captureOfficialReference(
  browser: Browser,
  referenceUrl: string,
  expectedBundleUrl: string,
  stagingRoot: string
): Promise<OfficialBrowserCapture> {
  const context = await browser.newContext({
    viewport: OFFICIAL_VIEWPORT,
    deviceScaleFactor: 1,
    locale: "zh-CN",
    reducedMotion: "no-preference"
  });
  const page = await context.newPage();
  const pageErrors: unknown[] = [];
  const consoleErrors: unknown[] = [];
  const requestFailures: unknown[] = [];
  let readiness: PublicUiReadinessEvidence | null = null;
  page.on("pageerror", (error) =>
    pageErrors.push({ message: error.message, stack: error.stack ?? null })
  );
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    consoleErrors.push({ text: message.text(), location: message.location() });
  });
  page.on("requestfailed", (request) =>
    requestFailures.push({
      url: request.url(),
      method: request.method(),
      resourceType: request.resourceType(),
      errorText: request.failure()?.errorText ?? null
    })
  );
  const captureRoot = path.join(stagingRoot, "private", "source-captures");
  await mkdir(captureRoot, { recursive: true });

  try {
    const bundleResponsePromise = page.waitForResponse(
      (response) => response.url() === expectedBundleUrl,
      { timeout: 60_000 }
    );
    await page.goto(referenceUrl, {
      waitUntil: "domcontentloaded",
      timeout: 60_000
    });
    const bundleResponse = await bundleResponsePromise;
    if (bundleResponse.status() !== 200) {
      throw new Error(`Official bundle returned HTTP ${bundleResponse.status()}`);
    }
    const headers = await bundleResponse.allHeaders();
    const selectedHeaders = Object.fromEntries(
      Object.entries(headers).filter(([key]) =>
        ["content-length", "content-type", "etag", "last-modified"].includes(key)
      )
    );

    const menuButtonCount = await selectSimplifiedChineseAndStart(page);
    readiness = await waitForOfficialPublicUiReady(page);
    const mainCanvasIndex = await findOfficialMainCanvasIndex(page);
    const canvasInventory = await inspectOfficialCanvases(page);
    const scene = await buildOfficialExtractionScene(
      page,
      mainCanvasIndex,
      menuButtonCount,
      readiness,
      stagingRoot
    );
    const motion = await captureOfficialMotion(
      page,
      mainCanvasIndex,
      stagingRoot,
      scene.evidence.motionRegion
    );
    const performanceEntry = await page.evaluate((url) => {
      const entry = performance.getEntriesByName(url).at(-1) as
        | PerformanceResourceTiming
        | undefined;
      return entry
        ? {
            name: entry.name,
            initiatorType: entry.initiatorType,
            startTime: entry.startTime,
            duration: entry.duration,
            transferSize: entry.transferSize,
            encodedBodySize: entry.encodedBodySize,
            decodedBodySize: entry.decodedBodySize
          }
        : null;
    }, expectedBundleUrl);

    return {
      capturedAt: new Date().toISOString(),
      pageUrl: page.url(),
      browserPerformanceOriginMs: await page.evaluate(
        () => performance.timeOrigin
      ),
      bundleEvidence: {
        url: bundleResponse.url(),
        status: bundleResponse.status(),
        resourceType: bundleResponse.request().resourceType(),
        headers: selectedHeaders,
        performanceEntry,
        responseBodyRead: false,
        responseBodyStored: false
      },
      canvasInventory,
      sceneSetupEvidence: scene.evidence,
      staticMedia: motion.staticMedia,
      motionVideo: motion.motionVideo,
      motionFrames: motion.motionFrames,
      motionPixelMetrics: motion.motionPixelMetrics,
      routeMotionPixelMetrics: motion.routeMotionPixelMetrics,
      runtimeErrors: {
        page: pageErrors,
        console: consoleErrors,
        request: requestFailures
      }
    };
  } catch (error) {
    await writeBlockedDiagnostics(
      page,
      captureRoot,
      error,
      readiness,
      { page: pageErrors, console: consoleErrors, request: requestFailures }
    );
    throw error;
  } finally {
    await context.close();
  }
}

async function writeBlockedDiagnostics(
  page: Parameters<typeof capturePublicUiSnapshot>[0],
  captureRoot: string,
  error: unknown,
  readiness: PublicUiReadinessEvidence | null,
  runtimeErrors: Record<string, readonly unknown[]>
): Promise<void> {
  let finalPublicSnapshot: unknown = null;
  try {
    finalPublicSnapshot = await capturePublicUiSnapshot(page, 0);
  } catch {
    // The primary error remains authoritative when the page is already gone.
  }
  const readinessFailure =
    error instanceof OfficialPublicUiReadinessError
      ? {
          stateChanges: error.stateChanges,
          finalSnapshot: error.finalSnapshot
        }
      : null;
  await writeFile(
    path.join(captureRoot, "blocked-public-ui-diagnostic.json"),
    `${JSON.stringify({
      capturedAt: new Date().toISOString(),
      error: error instanceof Error
        ? { name: error.name, message: error.message }
        : { name: "UnknownError", message: String(error) },
      successfulReadinessEvidence: readiness,
      readinessFailure,
      finalPublicSnapshot,
      runtimeErrors,
      boundary: {
        publicDomAndRenderedPixelsOnly: true,
        internalGameStateAccessed: false,
        responseBodiesRead: false,
        saveOrProfileInjected: false
      }
    }, null, 2)}\n`
  );
  try {
    await page.screenshot({
      path: path.join(captureRoot, "blocked-full-page.png"),
      fullPage: true,
      animations: "allow",
      caret: "hide",
      scale: "css"
    });
  } catch {
    // The JSON diagnostic still records the original fail-closed reason.
  }
}
