import { chromium, type BrowserContext, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  beginRuntimeSampling,
  installRuntimeSampling,
  readRuntimeSamples
} from "./browser-runtime-sampling";
import { round, runtimeStatistics } from "./runtime-statistics";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "./static-build-server";
import { createUiShellCapturePolicy } from
  "../visual-qa/ui-shell-runtime-capture-config";

const CAPTURE_POLICY = createUiShellCapturePolicy(
  process.env.FLUXLOOM_UI_SHELL_VARIANT
);
const ROUND_ID =
  process.env.FLUXLOOM_UI_SHELL_ROUND ??
  "r-ui-shell-atlas-u4-performance-20260802";
const OUTPUT_ROOT = path.resolve("artifacts", "visual-qa", ROUND_ID);
const BUDGETS = {
  frameP95Ms: 25,
  longTaskMaxMs: 100,
  densityCycleHeapGrowthMiB: 2,
  minimumSampleWindowMs: 7_000
} as const;

const entrypointSha256 = createHash("sha256")
  .update(await readFile(path.resolve("dist", "index.html")))
  .digest("hex");
const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding",
    "--enable-precise-memory-info"
  ]
});

try {
  const baseline = await profileShell(origin, false);
  const candidate = await profileShell(origin, true);
  const passed =
    candidate.frame.p95Ms <= BUDGETS.frameP95Ms &&
    (candidate.longTask?.maxMs ?? 0) <= BUDGETS.longTaskMaxMs &&
    candidate.densityCycles.heapGrowthMiB <=
      BUDGETS.densityCycleHeapGrowthMiB &&
    candidate.sampleDurationMs >= BUDGETS.minimumSampleWindowMs &&
    candidate.pageErrors.length === 0 &&
    candidate.consoleErrors.length === 0 &&
    candidate.atlasRequests.every((request) =>
      request.includes("fullscreen-ui-shell-v1@")
    ) &&
    candidate.densityCycles.singleResidentDensity;
  const report = {
    schemaVersion: 1,
    roundId: ROUND_ID,
    evidenceStatus: "u4-performance-candidate-only",
    candidateVariant: CAPTURE_POLICY.variant,
    runtimeApproved: false,
    aaaCertified: false,
    productionBuild: { production: true, entrypointSha256 },
    budgets: BUDGETS,
    baseline,
    candidate,
    passed
  };
  await mkdir(OUTPUT_ROOT, { recursive: true });
  await writeFile(
    path.join(OUTPUT_ROOT, "performance-report.json"),
    `${JSON.stringify(report, null, 2)}\n`
  );
  await writeFile(
    path.join(OUTPUT_ROOT, "performance-report.md"),
    renderReport(report)
  );
  const reportFiles = ["performance-report.json", "performance-report.md"];
  const hashes = await Promise.all(
    reportFiles.map(async (file) =>
      `${createHash("sha256")
        .update(await readFile(path.join(OUTPUT_ROOT, file)))
        .digest("hex")}  ${file}`
    )
  );
  await writeFile(
    path.join(OUTPUT_ROOT, "hashes.sha256"),
    `${hashes.join("\n")}\n`
  );
  console.log(JSON.stringify(report, null, 2));
  if (!passed) process.exitCode = 1;
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

async function profileShell(origin: string, candidate: boolean) {
  const context = await browser.newContext({
    viewport: { width: 1_440, height: 900 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const atlasRequests: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") consoleErrors.push(message.text());
  });
  page.on("request", (request) => {
    if (request.url().includes("fullscreen-ui-shell-v1@")) {
      atlasRequests.push(new URL(request.url()).pathname);
    }
  });

  try {
    await installRuntimeSampling(page);
    const query = candidate
      ? CAPTURE_POLICY.candidateQuery
      : "/?visual-qa=1";
    await page.goto(`${origin}${query}`);
    await waitForShell(page, candidate);
    if (candidate) {
      const variant = await page
        .locator("html")
        .getAttribute("data-ui-shell-atlas-variant");
      if (variant !== CAPTURE_POLICY.variant) {
        throw new Error(
          `UI shell variant was ${String(variant)}; expected ${CAPTURE_POLICY.variant}`
        );
      }
    }
    await page.getByRole("button", { name: "继续运行" }).click();
    await beginRuntimeSampling(page);
    const sampleStartedAt = performance.now();
    const memoryBefore = await collectHeapMiB(context, page);
    await exerciseShell(page);
    const densityCycles = candidate
      ? await exerciseDensityCycles(context, page, memoryBefore)
      : {
          cycles: 0,
          heapBeforeMiB: round(memoryBefore),
          heapAfterMiB: round(memoryBefore),
          heapGrowthMiB: 0,
          singleResidentDensity: true
        };
    await page.waitForTimeout(BUDGETS.minimumSampleWindowMs);
    const samples = await readRuntimeSamples(page);
    return {
      mode: candidate
        ? `${CAPTURE_POLICY.variant}-candidate`
        : "css-baseline",
      sampleDurationMs: round(performance.now() - sampleStartedAt),
      frame: runtimeStatistics(samples.frameIntervals),
      longTask: samples.longTasks.length
        ? runtimeStatistics(samples.longTasks)
        : null,
      longAnimationFrames: samples.longAnimationFrames.length,
      densityCycles,
      atlasRequests: [...new Set(atlasRequests)].sort(),
      pageErrors,
      consoleErrors
    };
  } finally {
    await context.close();
  }
}

async function waitForShell(page: Page, candidate: boolean): Promise<void> {
  await page.waitForFunction(
    (expectsAtlas) => {
      const worldReady =
        document.querySelector('canvas[data-world-ready="true"]') !== null;
      return (
        worldReady &&
        (!expectsAtlas ||
          document.documentElement.dataset.uiShellAtlas === "ready")
      );
    },
    candidate
  );
}

async function exerciseShell(page: Page): Promise<void> {
  for (let cycle = 0; cycle < 6; cycle += 1) {
    await page.keyboard.press("KeyB");
    await page.locator(".build-catalog-panel").waitFor({ state: "visible" });
    await page.keyboard.press("KeyB");
    await page.locator(".build-catalog-panel").waitFor({ state: "hidden" });
    await page.waitForTimeout(80);
  }
}

async function exerciseDensityCycles(
  context: BrowserContext,
  page: Page,
  heapBeforeMiB: number
) {
  const session = await context.newCDPSession(page);
  let singleResidentDensity = true;
  for (let cycle = 0; cycle < 6; cycle += 1) {
    const density = cycle % 2 === 0 ? 2 : 1;
    await session.send("Emulation.setDeviceMetricsOverride", {
      width: 1_440,
      height: 900,
      deviceScaleFactor: density,
      mobile: false
    });
    await page.evaluate(() => window.dispatchEvent(new Event("resize")));
    await page.waitForFunction(
      (expected) => {
        const canvases = Array.from(
          document.querySelectorAll<HTMLCanvasElement>(
            'canvas[data-ui-atlas-surface-state="ready"]'
          )
        );
        return (
          window.devicePixelRatio === expected &&
          document.documentElement.dataset.uiShellAtlas === "ready" &&
          canvases.length > 0 &&
          canvases.every(
            (canvas) => canvas.dataset.uiAtlasDensity === String(expected)
          )
        );
      },
      density
    );
    const densities = await page
      .locator('canvas[data-ui-atlas-surface-state="ready"]')
      .evaluateAll((canvases) => [
        ...new Set(canvases.map((canvas) => canvas.dataset.uiAtlasDensity))
      ]);
    singleResidentDensity &&= densities.length === 1;
  }
  const heapAfterMiB = await collectHeapMiB(context, page);
  return {
    cycles: 6,
    heapBeforeMiB: round(heapBeforeMiB),
    heapAfterMiB: round(heapAfterMiB),
    heapGrowthMiB: round(Math.max(0, heapAfterMiB - heapBeforeMiB)),
    singleResidentDensity
  };
}

async function collectHeapMiB(
  context: BrowserContext,
  page: Page
): Promise<number> {
  const session = await context.newCDPSession(page);
  await session.send("HeapProfiler.collectGarbage");
  return page.evaluate(() => {
    const memory = (
      performance as Performance & {
        memory?: { usedJSHeapSize: number };
      }
    ).memory;
    if (!memory) throw new Error("Chromium did not expose precise heap data");
    return memory.usedJSHeapSize / (1024 * 1024);
  });
}

function renderReport(report: {
  readonly passed: boolean;
  readonly baseline: Awaited<ReturnType<typeof profileShell>>;
  readonly candidate: Awaited<ReturnType<typeof profileShell>>;
}): string {
  return `# UI shell U4 production performance\n\n- Candidate variant: \`${CAPTURE_POLICY.variant}\`\n- Gate: **${report.passed ? "PASS" : "FAIL"}**\n- CSS baseline frame p95: ${report.baseline.frame.p95Ms} ms\n- Atlas candidate frame p95: ${report.candidate.frame.p95Ms} ms\n- Atlas candidate Long Task max: ${report.candidate.longTask?.maxMs ?? 0} ms\n- Six 1x/2x density swaps heap growth: ${report.candidate.densityCycles.heapGrowthMiB} MiB\n- Single resident density: ${report.candidate.densityCycles.singleResidentDensity}\n\nThis is production-browser candidate evidence only. It does not approve runtime retention or AAA quality.\n`;
}
