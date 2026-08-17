import { chromium } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  installVisualFixture,
  readInstalledVisualFixture
} from "./browser-fixture-storage";
import {
  applyCaptureZoom,
  assertRequestedArtLoaded,
  readCaptureMetadata
} from "./capture-browser-state";
import {
  createExtractorRecoveryTimelines
} from "./extractor-recovery-timelines";
import {
  VISUAL_CAPTURE_VARIANTS,
  extractorArtFromEnvironment,
  machineArtFromEnvironment,
  machineArtQuery
} from "./visual-capture-config";

const ROUND_ID =
  process.env.FLUXLOOM_VISUAL_ROUND ??
  "round-extractor-recovery";
const OUTPUT_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  ROUND_ID
);
const CAPTURE_ROOT = path.join(OUTPUT_ROOT, "captures");
const MACHINE_ART = machineArtFromEnvironment();
const EXTRACTOR_ART = extractorArtFromEnvironment();
const VARIANTS = VISUAL_CAPTURE_VARIANTS.filter(
  ({ id }) =>
    id === "desktop-zoom-050" ||
    id === "desktop-zoom-100"
);

await rm(OUTPUT_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });

const timelines = createExtractorRecoveryTimelines();
const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});
const captures = [];

try {
  for (const timeline of timelines) {
    for (const stage of ["before", "after"] as const) {
      const frame = timeline[stage];
      for (const variant of VARIANTS) {
        const context = await browser.newContext({
          viewport: variant.viewport,
          deviceScaleFactor: variant.deviceScaleFactor,
          locale: "zh-CN",
          colorScheme: "dark",
          reducedMotion: "reduce"
        });
        const page = await context.newPage();
        const pageErrors: string[] = [];
        page.on("pageerror", (error) =>
          pageErrors.push(error.message)
        );

        await page.goto(`${origin}/fixture`);
        await installVisualFixture(
          page,
          frame.serialized,
          `extractor-recovery-${timeline.id}-${stage}`
        );
        if (
          (await readInstalledVisualFixture(page)) !==
          frame.serialized
        ) {
          throw new Error(
            `${timeline.id}/${stage}/${variant.id} fixture storage read-back failed`
          );
        }
        const focus = encodeURIComponent(
          `${timeline.extractorPosition.x},${timeline.extractorPosition.y}`
        );
        await page.goto(
          `${origin}/?visual-qa=1&blind=1&focus=${focus}${machineArtQuery(
            MACHINE_ART,
            EXTRACTOR_ART
          )}`
        );
        await page.locator("canvas").waitFor({ state: "visible" });
        await waitForReady(page, pageErrors);
        await assertRequestedArtLoaded(page);
        const inspectorStateLocator = page.locator(
          "[data-testid='building-state']"
        );
        const inspectorStates =
          await inspectorStateLocator.allTextContents();
        if (inspectorStates.length !== 1) {
          const loadedTick = await page
            .locator("html")
            .getAttribute("data-visual-qa-tick");
          throw new Error(
            `${timeline.id}/${stage}/${variant.id} expected one inspector state at ${timeline.extractorPosition.x},${timeline.extractorPosition.y}; found ${inspectorStates.length}; loaded tick ${loadedTick}; url ${page.url()}. Text tail: ${(
              await page.locator("body").innerText()
            ).slice(-240)}`
          );
        }
        await applyCaptureZoom(page, variant.zoom);
        if (pageErrors.length > 0) {
          throw new Error(pageErrors.join(" | "));
        }
        const actualTick = Number(
          await page
            .locator("html")
            .getAttribute("data-visual-qa-tick")
        );
        if (actualTick !== frame.tick) {
          throw new Error(
            `${timeline.id}/${stage} loaded tick ${actualTick}, expected ${frame.tick}`
          );
        }

        const filename = `${timeline.id}--${stage}--${variant.id}.png`;
        const absolutePath = path.join(CAPTURE_ROOT, filename);
        await page.screenshot({
          path: absolutePath,
          animations: "disabled",
          caret: "hide",
          scale: "device"
        });
        const bytes = await readFile(absolutePath);
        captures.push({
          timelineId: timeline.id,
          stage,
          variantId: variant.id,
          file: path.relative(OUTPUT_ROOT, absolutePath),
          sha256: createHash("sha256")
            .update(bytes)
            .digest("hex"),
          tick: actualTick,
          extractorState: frame.extractorState,
          inspectorState: (inspectorStates[0] ?? "").trim(),
          delivered: frame.delivered,
          viewport: variant.viewport,
          deviceScaleFactor: variant.deviceScaleFactor,
          ...(await readCaptureMetadata(page))
        });
        await context.close();
      }
    }
  }
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

await writeFile(
  path.join(OUTPUT_ROOT, "timeline-manifest.json"),
  `${JSON.stringify(
    {
      schemaVersion: 1,
      roundId: ROUND_ID,
      productionBuild: true,
      machineArt: MACHINE_ART,
      extractorArt: EXTRACTOR_ART,
      seed: 37,
      timelines: timelines.map((timeline) => ({
        id: timeline.id,
        extractorPosition: timeline.extractorPosition,
        action: timeline.action,
        actionPlacements: timeline.actionPlacements,
        before: withoutSerialized(timeline.before),
        after: withoutSerialized(timeline.after),
        beforeEvents: timeline.beforeEvents,
        recoveryEvents: timeline.recoveryEvents
      })),
      captures
    },
    null,
    2
  )}\n`
);

console.log(
  JSON.stringify(
    {
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      timelines: timelines.length,
      captures: captures.length
    },
    null,
    2
  )
);

async function waitForReady(
  page: import("@playwright/test").Page,
  pageErrors: readonly string[]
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
      [
        ...pageErrors,
        ...fatalMessages.map((message) => `UI: ${message}`)
      ].join(" | ") || "Recovery capture did not become ready",
      { cause: error }
    );
  }
}

function withoutSerialized(
  frame: ReturnType<
    typeof createExtractorRecoveryTimelines
  >[number]["before"]
) {
  return {
    tick: frame.tick,
    extractorState: frame.extractorState,
    delivered: frame.delivered,
    saveSha256: frame.saveSha256
  };
}
