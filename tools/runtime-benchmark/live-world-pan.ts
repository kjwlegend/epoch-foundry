import { chromium } from "@playwright/test";
import {
  beginRuntimeSampling,
  installRuntimeSampling,
  readRuntimeSamples
} from "./browser-runtime-sampling";

const origin = process.env.FLUXLOOM_LIVE_ORIGIN ?? "http://127.0.0.1:4173";
const headless = process.env.FLUXLOOM_RUNTIME_HEADLESS !== "false";
const browser = await chromium.launch({
  headless,
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});

try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    locale: "zh-CN",
    reducedMotion: "reduce"
  });
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await installRuntimeSampling(page);
  await page.goto(`${origin}/play?intent=new&performance-pan=1`);
  const canvas = page.locator('canvas[data-world-ready="true"]');
  await canvas.waitFor({ state: "visible", timeout: 30_000 });
  await page.waitForTimeout(1_000);
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error("World canvas has no bounds");

  const startX = bounds.x + bounds.width * 0.38;
  const centerY = bounds.y + bounds.height * 0.58;
  await page.mouse.move(startX, centerY);
  await page.mouse.down({ button: "right" });
  await beginRuntimeSampling(page);
  const dragEvents = 600;
  await canvas.evaluate(async (target, sample) => {
    const element = target as HTMLCanvasElement;
    for (let frame = 0; frame < sample.dragEvents / 4; frame += 1) {
      for (let burst = 0; burst < 4; burst += 1) {
        const index = frame * 4 + burst;
        const sweep = index % 160;
        const progress = sweep <= 80 ? sweep / 80 : (160 - sweep) / 80;
        element.dispatchEvent(new PointerEvent("pointermove", {
          bubbles: true,
          buttons: 2,
          pointerId: 1,
          clientX: sample.left + sample.width * (0.25 + progress * 0.5),
          clientY: sample.centerY + Math.sin(index * 0.19) * 48
        }));
      }
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    }
  }, {
    dragEvents,
    left: bounds.x,
    width: bounds.width,
    centerY
  });
  await page.mouse.up({ button: "right" });
  await page.waitForTimeout(300);
  const samples = await readRuntimeSamples(page);
  const frame = statistics(samples.frameIntervals);
  const advance = statistics(samples.phaseDurations.advance);
  const render = statistics(samples.phaseDurations.render);
  const emit = statistics(samples.phaseDurations.emit);
  const longTask = statistics(samples.longTasks);
  const phaseGatePassed = [advance.p95, render.p95, emit.p95]
    .every((duration) => duration < 25) &&
    samples.phaseSpikes.length === 0;
  // Software-headless Chromium spends most of each interval in SwiftShader
  // composition outside the measured application phases. Only a headed,
  // hardware run can assert the end-to-end frame/long-task gate.
  const passed = phaseGatePassed && pageErrors.length === 0 && (
    headless || (frame.p95 < 25 && longTask.max <= 100)
  );
  const report = {
    origin,
    headless,
    passed,
    gate: headless ? "application-cpu-phases" : "hardware-frame-and-cpu",
    dragEvents,
    frame,
    advance,
    render,
    emit,
    longTask,
    longAnimationFrameCount: samples.longAnimationFrames.length,
    renderSpikeCount: samples.phaseSpikes.filter(({ name }) => name === "render").length,
    heapUsedMiB: samples.heapUsedMiB,
    pageErrors
  };
  console.log(JSON.stringify(report, null, 2));
  if (!passed) process.exitCode = 1;
} finally {
  await browser.close();
}

function statistics(values: readonly number[]): {
  readonly count: number;
  readonly median: number;
  readonly p95: number;
  readonly max: number;
} {
  if (values.length === 0) return { count: 0, median: 0, p95: 0, max: 0 };
  const sorted = [...values].sort((left, right) => left - right);
  const at = (ratio: number) => sorted[Math.min(
    sorted.length - 1,
    Math.floor((sorted.length - 1) * ratio)
  )] ?? 0;
  return {
    count: sorted.length,
    median: round(at(0.5)),
    p95: round(at(0.95)),
    max: round(sorted.at(-1) ?? 0)
  };
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
