import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Page } from "@playwright/test";
import {
  installVisualFixture,
  readInstalledVisualFixture
} from "./browser-fixture-storage";
import { sha256 } from "./capture-belt-motion-evidence-model";
import type { VisualSceneFixture } from "./visual-scenarios";

export type BeltMotionPhase = "normal" | "paused" | "resumed";

export interface BrowserDatasetSnapshot {
  readonly capturedAtIso: string;
  readonly browserEpochMs: number;
  readonly pagePerformanceMs: number;
  readonly url: string;
  readonly locationSearch: string;
  readonly root: Readonly<Record<string, string | undefined>>;
  readonly shell: Readonly<Record<string, string | undefined>>;
  readonly canvas: Readonly<Record<string, string | undefined>>;
  readonly primaryControl: {
    readonly ariaLabel: string | null;
    readonly ariaPressed: string | null;
    readonly text: string;
  };
  readonly speedText: string;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
    readonly devicePixelRatio: number;
  };
  readonly reducedMotion: boolean;
}

export interface PublicControlAction {
  readonly action: "pause" | "resume";
  readonly beforeEpochMs: number;
  readonly afterEpochMs: number;
  readonly midpointEpochMs: number;
  readonly state: BrowserDatasetSnapshot;
}

export interface CapturedFrame {
  readonly phase: BeltMotionPhase;
  readonly index: number;
  readonly targetElapsedMs: number;
  readonly actualElapsedMs: number;
  readonly file: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly state: BrowserDatasetSnapshot;
}

export async function installFixtureAndOpenDefaultRoute(
  page: Page,
  origin: string,
  fixture: VisualSceneFixture
): Promise<void> {
  await page.goto(`${origin}/fixture`);
  await installVisualFixture(page, fixture.serialized, fixture.id);
  const installed = await readInstalledVisualFixture(page);
  if (installed !== fixture.serialized) {
    throw new Error("Belt topology fixture failed canonical read-back");
  }

  await page.goto(`${origin}/`, { waitUntil: "networkidle" });
  await page
    .locator("canvas[data-world-ready]")
    .waitFor({ state: "visible" });
  await page.waitForFunction(
    () =>
      document.querySelector<HTMLCanvasElement>(
        "canvas[data-world-ready]"
      )?.dataset.worldReady === "true",
    undefined,
    { timeout: 30_000 }
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
    });
  });

  const state = await readBrowserDatasetSnapshot(page);
  if (state.locationSearch !== "") {
    throw new Error(`Expected ordinary default route, received ${state.url}`);
  }
  if (state.root.visualQaReady !== undefined) {
    throw new Error("Default evidence route unexpectedly enabled visual QA mode");
  }
  if (state.root.beltRenderMode !== "continuous-v1") {
    throw new Error(
      `Default route reported belt mode ${state.root.beltRenderMode ?? "missing"}`
    );
  }
  if (state.speedText !== "1×") {
    throw new Error(`Default simulation speed is ${state.speedText || "missing"}`);
  }
  if (state.primaryControl.ariaPressed !== "false") {
    throw new Error("Default runtime did not begin in the running state");
  }
  if (
    state.viewport.width !== 1440 ||
    state.viewport.height !== 900 ||
    state.viewport.devicePixelRatio !== 1 ||
    state.reducedMotion
  ) {
    throw new Error(
      `Capture environment mismatch: ${JSON.stringify(state.viewport)}, reducedMotion=${state.reducedMotion}`
    );
  }
}

export async function readBrowserDatasetSnapshot(
  page: Page
): Promise<BrowserDatasetSnapshot> {
  const browser = await page.evaluate(() => {
    const shell = document.querySelector<HTMLElement>(".game-shell");
    const canvas = document.querySelector<HTMLCanvasElement>(
      "canvas[data-world-ready]"
    );
    return {
      capturedAtIso: new Date().toISOString(),
      browserEpochMs: Date.now(),
      pagePerformanceMs: performance.now(),
      url: location.href,
      locationSearch: location.search,
      root: { ...document.documentElement.dataset },
      shell: shell ? { ...shell.dataset } : {},
      canvas: canvas ? { ...canvas.dataset } : {},
      viewport: {
        width: innerWidth,
        height: innerHeight,
        devicePixelRatio
      },
      reducedMotion: matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    };
  });
  const control = page.getByTestId("simulation-primary-control");
  const speed = page.locator(".sim-controls button").nth(1);
  return {
    ...browser,
    primaryControl: {
      ariaLabel: await control.getAttribute("aria-label"),
      ariaPressed: await control.getAttribute("aria-pressed"),
      text: (await control.innerText()).trim()
    },
    speedText: (await speed.innerText()).trim()
  };
}

export async function pauseThroughPublicControl(
  page: Page
): Promise<PublicControlAction> {
  const control = page.getByTestId("simulation-primary-control");
  const beforeEpochMs = await page.evaluate(() => Date.now());
  await control.click();
  const afterEpochMs = await page.evaluate(() => Date.now());
  await page.getByTestId("pause-menu").waitFor({ state: "visible" });
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="simulation-primary-control"]')
        ?.getAttribute("aria-pressed") === "true"
  );
  return controlAction(
    "pause",
    beforeEpochMs,
    afterEpochMs,
    await readBrowserDatasetSnapshot(page)
  );
}

export async function resumeThroughPublicControl(
  page: Page
): Promise<PublicControlAction> {
  const menu = page.getByTestId("pause-menu");
  const resume = menu.getByRole("button", {
    name: "继续运行"
  });
  const beforeEpochMs = await page.evaluate(() => Date.now());
  await resume.click();
  const afterEpochMs = await page.evaluate(() => Date.now());
  await menu.waitFor({ state: "hidden" });
  await page.waitForFunction(
    () =>
      document
        .querySelector('[data-testid="simulation-primary-control"]')
        ?.getAttribute("aria-pressed") === "false"
  );
  return controlAction(
    "resume",
    beforeEpochMs,
    afterEpochMs,
    await readBrowserDatasetSnapshot(page)
  );
}

export async function captureTimedFrames(
  page: Page,
  outputRoot: string,
  phase: BeltMotionPhase,
  durationMs: number,
  frameCount: number
): Promise<readonly CapturedFrame[]> {
  if (frameCount < 2 || durationMs <= 0) {
    throw new Error("Timed frame capture requires two frames and positive time");
  }
  const phaseRoot = path.join(outputRoot, "frames", phase);
  const phaseStartedAt = Date.now();
  const frames: CapturedFrame[] = [];
  for (let index = 0; index < frameCount; index += 1) {
    const targetElapsedMs = Math.round(
      (durationMs * index) / (frameCount - 1)
    );
    const waitMs = phaseStartedAt + targetElapsedMs - Date.now();
    if (waitMs > 0) await page.waitForTimeout(waitMs);
    const state = await readBrowserDatasetSnapshot(page);
    const filename = `frame-${String(index).padStart(2, "0")}--${String(
      targetElapsedMs
    ).padStart(5, "0")}ms.png`;
    const filePath = path.join(phaseRoot, filename);
    await page.screenshot({
      path: filePath,
      caret: "hide",
      scale: "css"
    });
    const bytes = await readFile(filePath);
    frames.push({
      phase,
      index,
      targetElapsedMs,
      actualElapsedMs: Date.now() - phaseStartedAt,
      file: path.relative(outputRoot, filePath),
      sha256: sha256(bytes),
      bytes: bytes.byteLength,
      state
    });
  }
  return frames;
}

function controlAction(
  action: "pause" | "resume",
  beforeEpochMs: number,
  afterEpochMs: number,
  state: BrowserDatasetSnapshot
): PublicControlAction {
  return {
    action,
    beforeEpochMs,
    afterEpochMs,
    midpointEpochMs: (beforeEpochMs + afterEpochMs) / 2,
    state
  };
}
