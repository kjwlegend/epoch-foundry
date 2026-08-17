import { chromium, type Browser } from "@playwright/test";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import os from "node:os";
import path from "node:path";
import { PNG } from "pngjs";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  publishStagedDirectory,
  renderSha256Sums,
  sha256File
} from "./local-flow-diagnostic-artifacts";

const ROUND_ID = evidenceRoundId(
  "FLUXLOOM_DEFAULT_RUNTIME_TRUTH_ROUND",
  "r-default-runtime-truth-20260803"
);
const VIEWPORT = { width: 1440, height: 900 } as const;
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const STAGING_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  `.${ROUND_ID}.staging-${process.pid}`
);
const CAPTURE_ROOT = path.join(STAGING_ROOT, "captures");
const READY_DATASET = {
  uiShellAtlasVariant: "atlas-v2",
  uiShellAtlas: "ready",
  machineCompletionRequested: "completion-v1",
  machineCompletionArt: "ready",
  worldSurfaceRequested: "completion-v1",
  worldSurfaceArt: "ready",
  materialItemRequested: "completion-v1",
  materialItemArt: "ready"
} as const;
const FORBIDDEN_DATASET = [
  "machineCompletionFallback",
  "worldSurfaceFallback",
  "materialItemFallback"
] as const;
const LIVING_WORKSHOP_HUD_SELECTOR =
  '.game-shell[data-hud-material="living-workshop-v1"]';
const KEY_REGIONS = [
  ["game-shell", ".game-shell"],
  ["status-beam", ".loom-status-beam"],
  ["mission-card", ".mission-card"],
  ["material-pouch", ".material-pouch"],
  ["control-cluster", ".loom-control-cluster"],
  ["technology-track", ".technology-track"],
  ["workshop-blueprint", ".workshop-blueprint"],
  ["tutorial-panel", ".tutorial-panel"],
  ["tool-dock", ".tool-dock"],
  ["hint-strip", ".hint-strip"],
  ["placement-preview", ".placement-preview-status"],
  ["build-catalog", ".build-catalog-panel"],
  ["building-inspector", ".building-inspector"],
  ["pause-menu", ".pause-menu"],
  ["settings-dialog", ".settings-dialog"],
  ["reset-confirm-dialog", ".reset-confirm-dialog"],
  ["asset-fallback-banner", ".asset-fallback-banner"],
  ["loading-screen", ".loading-screen"],
  ["fatal-screen", ".fatal-screen"],
  ["keyboard-grid-cursor", ".keyboard-grid-cursor"]
] as const;

await rm(STAGING_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });

let server: Server | null = null;
let browser: Browser | null = null;
try {
  const started = await startStaticBuildServer();
  server = started.server;
  browser = await chromium.launch({
    args: [
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding"
    ]
  });
  const context = await browser.newContext({
    viewport: VIEWPORT,
    deviceScaleFactor: 1,
    locale: "zh-CN"
  });
  await context.addInitScript({
    content: "globalThis.__name = function(value) { return value; };"
  });
  const page = await context.newPage();
  const pageErrors: Array<{ message: string; stack: string | null }> = [];
  const consoleErrors: Array<{
    text: string;
    location: { url: string; lineNumber: number; columnNumber: number };
  }> = [];
  const requestFailures: Array<{
    url: string;
    method: string;
    errorText: string | null;
  }> = [];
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
      errorText: request.failure()?.errorText ?? null
    })
  );

  await page.goto(`${started.origin}/`, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(
    ({ ready, forbidden }) => {
      const dataset = document.documentElement.dataset;
      return (
        document.querySelectorAll('canvas[data-world-ready="true"]').length === 1 &&
        Object.entries(ready).every(([key, value]) => dataset[key] === value) &&
        forbidden.every((key) => dataset[key] === undefined)
      );
    },
    { ready: READY_DATASET, forbidden: FORBIDDEN_DATASET },
    { timeout: 60_000 }
  );
  await page.waitForFunction((livingWorkshopSelector) => {
    const livingWorkshop = document.querySelector(
      livingWorkshopSelector
    );
    const surfaces = [...document.querySelectorAll<HTMLElement>(
      '[data-ui-atlas-surface="true"]'
    )].filter((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 && style.display !== "none" &&
        style.visibility !== "hidden" && Number(style.opacity) > 0;
    });
    return livingWorkshop !== null && surfaces.every((element) =>
      element.dataset.uiAtlasSurfaceState === "ready" &&
      element.dataset.uiAtlasVariant === "atlas-v2"
    );
  }, LIVING_WORKSHOP_HUD_SELECTOR, { timeout: 60_000 });
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => requestAnimationFrame(() =>
      requestAnimationFrame(() => resolve())
    ));
  });

  const beforeCapture = await captureDomTruth(page, KEY_REGIONS);
  const fullPageFile = "captures/default-route-full-page.png";
  const worldCanvasFile = "captures/default-route-main-world-canvas.png";
  await page.screenshot({
    path: path.join(STAGING_ROOT, fullPageFile),
    fullPage: true,
    animations: "allow",
    caret: "hide",
    scale: "css"
  });
  await page.locator('canvas[data-world-ready="true"]').screenshot({
    path: path.join(STAGING_ROOT, worldCanvasFile),
    animations: "allow",
    caret: "hide",
    scale: "css"
  });
  const afterCapture = await captureDomTruth(page, KEY_REGIONS);
  const screenshotRecords = await Promise.all([
    describePng(STAGING_ROOT, fullPageFile, "full-page-composited-screenshot"),
    describePng(
      STAGING_ROOT,
      worldCanvasFile,
      "world-canvas-bounds-composited-screenshot"
    )
  ]);
  const url = new URL(page.url());
  const readyAfterCapture = Object.entries(READY_DATASET).every(
    ([key, value]) => afterCapture.htmlDataset[key] === value
  );
  const fallbackAbsentAfterCapture = FORBIDDEN_DATASET.every(
    (key) => afterCapture.htmlDataset[key] === undefined
  );
  const livingWorkshopHudReady = afterCapture.regions
    .find(({ id }) => id === "game-shell")
    ?.instances.some(
      ({ dataset }) => dataset.hudMaterial === "living-workshop-v1"
    ) ?? false;
  const worldCanvases = afterCapture.canvases.filter(
    (canvas) => canvas.dataset.worldReady === "true"
  );
  const visibleRegions = afterCapture.regions
    .filter((region) => region.classification === "default-visible")
    .map((region) => region.id);
  const manifest = {
    schemaVersion: 1,
    roundId: ROUND_ID,
    evidenceStatus: "default-route-observation-only",
    capturedAt: new Date().toISOString(),
    truthBoundary: {
      defaultVisibleMeans:
        "rendered, CSS-visible, non-zero size, and intersecting the initial 1440x900 viewport",
      presentHiddenMeans:
        "present in the default DOM but not visible in the initial viewport",
      notRenderedMeans:
        "absent from this default-route DOM observation",
      codeReachabilityMeasured: false,
      notDefaultVisibleDoesNotProveCodeUnreachable: true,
      datasetReadyDoesNotProvePixelsDrawn: true,
      screenshotsArePixelEvidenceForThisSingleDefaultObservation: true,
      mainCanvasScreenshotUsesCanvasBoundsAndIncludesOverlappingDomHud: true
    },
    capturePolicy: {
      freshChromiumProcess: true,
      freshContextWithoutStorageState: true,
      route: "/",
      query: "",
      hash: "",
      fixtureInjected: false,
      runtimeStateInjected: false,
      instrumentationInitScripts: [
        "esbuild function-name compatibility shim; does not mutate game state"
      ],
      interactionsBeforeCapture: [],
      viewport: VIEWPORT,
      deviceScaleFactor: 1,
      locale: "zh-CN"
    },
    runtime: {
      actualPathname: url.pathname,
      actualSearch: url.search,
      actualHash: url.hash,
      userAgent: await page.evaluate(() => navigator.userAgent),
      browser: `chromium ${browser.version()}`,
      os: { platform: os.platform(), release: os.release(), arch: os.arch() },
      productionBuildEntrypoint: "dist/index.html",
      productionBuildEntrypointSha256: await sha256File(path.resolve("dist/index.html"))
    },
    readinessContract: {
      requiredHtmlDataset: READY_DATASET,
      forbiddenHtmlDataset: FORBIDDEN_DATASET,
      beforeCapture: beforeCapture.htmlDataset,
      afterCapture: afterCapture.htmlDataset
    },
    runtimeErrors: { page: pageErrors, console: consoleErrors, request: requestFailures },
    canvases: afterCapture.canvases,
    uiAtlasSurfaces: afterCapture.uiAtlasSurfaces,
    generatedMaterialSymbols: afterCapture.generatedMaterialSymbols,
    defaultUiRegions: afterCapture.regions,
    defaultVisibleRegionIds: visibleRegions,
    notDefaultVisibleRegionIds: afterCapture.regions
      .filter((region) => region.classification !== "default-visible")
      .map((region) => region.id),
    screenshots: screenshotRecords,
    validation: {
      defaultRouteWithoutQueryOrHash:
        url.pathname === "/" && url.search === "" && url.hash === "",
      completionDatasetsReadyAfterCapture: readyAfterCapture,
      completionFallbackDatasetsAbsentAfterCapture: fallbackAbsentAfterCapture,
      livingWorkshopHudReady,
      visibleUiAtlasSurfacesReady:
        afterCapture.uiAtlasSurfaces
          .filter((surface) => surface.defaultVisible)
          .every((surface) => surface.dataset.uiAtlasSurfaceState === "ready"),
      exactlyOneWorldReadyCanvas: worldCanvases.length === 1,
      worldCanvasMatchesViewport:
        worldCanvases[0]?.backingWidth === VIEWPORT.width &&
        worldCanvases[0]?.backingHeight === VIEWPORT.height,
      zeroPageErrors: pageErrors.length === 0,
      zeroConsoleErrors: consoleErrors.length === 0,
      zeroRequestFailures: requestFailures.length === 0
    }
  };
  const manifestFile = path.join(STAGING_ROOT, "capture-manifest.json");
  await writeFile(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  const hashRecords = [
    ...screenshotRecords.map(({ file, sha256 }) => ({ file, sha256 })),
    { file: "capture-manifest.json", sha256: await sha256File(manifestFile) }
  ];
  await writeFile(
    path.join(STAGING_ROOT, "hashes.sha256"),
    renderSha256Sums(hashRecords)
  );
  await context.close();
  await publishStagedDirectory(STAGING_ROOT, OUTPUT_ROOT);
  console.log(JSON.stringify({
    roundId: ROUND_ID,
    output: OUTPUT_ROOT,
    htmlDataset: afterCapture.htmlDataset,
    canvasCount: afterCapture.canvases.length,
    worldCanvas: worldCanvases[0] ?? null,
    defaultVisibleRegionIds: visibleRegions,
    notDefaultVisibleRegionIds: manifest.notDefaultVisibleRegionIds,
    screenshotHashes: Object.fromEntries(
      screenshotRecords.map(({ file, sha256 }) => [file, sha256])
    ),
    errors: manifest.runtimeErrors,
    validation: manifest.validation
  }, null, 2));
} catch (error) {
  await rm(STAGING_ROOT, { recursive: true, force: true });
  throw error;
} finally {
  if (browser) await browser.close();
  if (server) await closeStaticBuildServer(server);
}

async function captureDomTruth(
  page: import("@playwright/test").Page,
  regionSpecs: readonly (readonly [string, string])[]
) {
  return page.evaluate((specs) => {
    const round = (value: number) => Math.round(value * 100) / 100;
    const dataset = (element: HTMLElement) => Object.fromEntries(
      Object.entries(element.dataset).sort(([left], [right]) => left.localeCompare(right))
    );
    const inspect = (element: HTMLElement) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const defaultVisible = rect.width > 0 && rect.height > 0 &&
        style.display !== "none" && style.visibility !== "hidden" &&
        Number(style.opacity) > 0 && rect.right > 0 && rect.bottom > 0 &&
        rect.left < innerWidth && rect.top < innerHeight;
      return {
        defaultVisible,
        rect: {
          x: round(rect.x), y: round(rect.y), width: round(rect.width),
          height: round(rect.height), right: round(rect.right), bottom: round(rect.bottom)
        },
        display: style.display,
        visibility: style.visibility,
        opacity: style.opacity
      };
    };
    const canvases = [...document.querySelectorAll<HTMLCanvasElement>("canvas")].map(
      (canvas, index) => ({
        index,
        className: canvas.className,
        backingWidth: canvas.width,
        backingHeight: canvas.height,
        clientWidth: canvas.clientWidth,
        clientHeight: canvas.clientHeight,
        dataset: dataset(canvas),
        ...inspect(canvas)
      })
    );
    const uiAtlasSurfaces = [...document.querySelectorAll<HTMLCanvasElement>(
      'canvas[data-ui-atlas-surface="true"]'
    )].map((surface) => ({ dataset: dataset(surface), ...inspect(surface) }));
    const materialSymbols = [...document.querySelectorAll<HTMLElement>(
      ".generated-material-symbol[data-material-symbol-id][data-material-symbol-role]"
    )].map((symbol) => ({ dataset: dataset(symbol), ...inspect(symbol) }));
    return {
      htmlDataset: dataset(document.documentElement),
      canvases,
      uiAtlasSurfaces,
      generatedMaterialSymbols: {
        total: materialSymbols.length,
        defaultVisible: materialSymbols.filter((symbol) => symbol.defaultVisible).length,
        instances: materialSymbols
      },
      regions: specs.map(([id, selector]) => {
        const elements = [...document.querySelectorAll<HTMLElement>(selector)];
        const instances = elements.map((element) => ({
          tagName: element.tagName.toLowerCase(),
          role: element.getAttribute("role"),
          ariaLabel: element.getAttribute("aria-label"),
          textPreview: (element.innerText || element.textContent || "")
            .replace(/\s+/g, " ").trim().slice(0, 240),
          dataset: dataset(element),
          ...inspect(element)
        }));
        const visibleCount = instances.filter((item) => item.defaultVisible).length;
        return {
          id, selector, presentCount: elements.length, visibleCount,
          classification: elements.length === 0
            ? "not-rendered-on-default-route"
            : visibleCount > 0 ? "default-visible" : "present-hidden",
          codeReachability: "not-measured",
          instances
        };
      })
    };
  }, regionSpecs);
}

function evidenceRoundId(environmentName: string, fallback: string): string {
  const value = process.env[environmentName] ?? fallback;
  if (!/^r-[a-z0-9-]+$/.test(value)) {
    throw new Error(`${environmentName} must use lowercase r-<kebab-case>`);
  }
  return value;
}

async function describePng(root: string, file: string, method: string) {
  const absolutePath = path.join(root, file);
  const bytes = await readFile(absolutePath);
  const png = PNG.sync.read(bytes);
  let nonTransparentPixels = 0;
  for (let offset = 3; offset < png.data.length; offset += 4) {
    if ((png.data[offset] ?? 0) > 0) nonTransparentPixels += 1;
  }
  return {
    file,
    method,
    sha256: await sha256File(absolutePath),
    bytes: bytes.length,
    width: png.width,
    height: png.height,
    nonTransparentPixelRatio: nonTransparentPixels / (png.width * png.height)
  };
}
