import type { Browser, Page } from "@playwright/test";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { decodeSave } from "@fluxloom/sim";
import { createHash } from "node:crypto";
import {
  installVisualFixture,
  readInstalledVisualFixture
} from "./browser-fixture-storage";
import {
  panInfiniteWorldCamera,
  waitForInfiniteWorldReady
} from "./infinite-world-browser-authority";
import type {
  CapturedInfiniteWorldFrame,
  InfiniteWorldCapturePaths,
  InfiniteWorldComparisonRecord,
  InfiniteWorldSequenceRecord
} from "./infinite-world-capture-record";
import {
  captureInfiniteWorldDiagnostic,
  captureInfiniteWorldFrame,
  compareInfiniteWorldFrames,
  requiredInfiniteWorldFrame
} from "./infinite-world-frame-capture";
import {
  INFINITE_WORLD_ORACLE_DEVICE_SCALE_FACTOR,
  INFINITE_WORLD_ORACLE_VIEWPORT,
  type InfiniteWorldSeamPlan
} from "./infinite-world-seam-plan";
import type { VisualSceneFixture } from "./visual-scenarios";

export async function captureInfiniteWorldSeamPlan(
  browser: Browser,
  analysisPage: Page,
  origin: string,
  fixture: VisualSceneFixture,
  plan: InfiniteWorldSeamPlan,
  paths: InfiniteWorldCapturePaths
): Promise<InfiniteWorldSequenceRecord> {
  const context = await browser.newContext({
    viewport: INFINITE_WORLD_ORACLE_VIEWPORT,
    deviceScaleFactor:
      INFINITE_WORLD_ORACLE_DEVICE_SCALE_FACTOR,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const failures: string[] = [];
  const frames: CapturedInfiniteWorldFrame[] = [];
  const comparisons: InfiniteWorldComparisonRecord[] = [];
  let initialUrl = "";
  let installedFixtureByteIdentical = false;
  let installedFixtureSemanticUnchanged = false;
  let installedFixtureSha256: string | null = null;
  let diagnosticScreenshot: string | null = null;

  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  try {
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      fixture.serialized,
      fixture.id
    );
    const captureUrl = new URL("/", origin);
    captureUrl.searchParams.set("visual-qa", "1");
    captureUrl.searchParams.set("blind", "1");
    captureUrl.searchParams.set(
      "visual-presentation",
      "world-capture"
    );
    captureUrl.searchParams.set(
      "camera",
      `${plan.cameraA.x},${plan.cameraA.y}`
    );
    captureUrl.searchParams.set(
      "world-zoom",
      String(plan.zoom)
    );
    initialUrl = captureUrl.href;
    await page.goto(initialUrl);
    await waitForInfiniteWorldReady(page);

    frames.push(
      await captureInfiniteWorldFrame(
        page,
        fixture,
        plan,
        "a-first",
        plan.cameraA,
        paths
      )
    );
    await panInfiniteWorldCamera(
      page,
      plan.cameraA,
      plan.cameraB,
      plan.zoom,
      fixture.tick
    );
    frames.push(
      await captureInfiniteWorldFrame(
        page,
        fixture,
        plan,
        "b",
        plan.cameraB,
        paths
      )
    );
    await panInfiniteWorldCamera(
      page,
      plan.cameraB,
      plan.cameraA,
      plan.zoom,
      fixture.tick
    );
    frames.push(
      await captureInfiniteWorldFrame(
        page,
        fixture,
        plan,
        "a-return",
        plan.cameraA,
        paths
      )
    );

    comparisons.push(
      await compareInfiniteWorldFrames(
        analysisPage,
        plan,
        "adjacent-a-vs-b",
        requiredInfiniteWorldFrame(frames, "a-first"),
        requiredInfiniteWorldFrame(frames, "b"),
        paths
      ),
      await compareInfiniteWorldFrames(
        analysisPage,
        plan,
        "adjacent-b-vs-a-return",
        requiredInfiniteWorldFrame(frames, "b"),
        requiredInfiniteWorldFrame(frames, "a-return"),
        paths
      ),
      await compareInfiniteWorldFrames(
        analysisPage,
        plan,
        "roundtrip-a-vs-a-return",
        requiredInfiniteWorldFrame(frames, "a-first"),
        requiredInfiniteWorldFrame(frames, "a-return"),
        paths
      )
    );
    for (const comparison of comparisons) {
      if (!comparison.passed) {
        failures.push(
          `${comparison.id} is not an exact informative RGBA match`
        );
      }
    }

    const installed = await readInstalledVisualFixture(page);
    installedFixtureByteIdentical = installed === fixture.serialized;
    installedFixtureSha256 = installed
      ? sha256(Buffer.from(installed, "utf8"))
      : null;
    installedFixtureSemanticUnchanged =
      installed !== null &&
      JSON.stringify(
        decodeSave(installed, SIMULATION_CONTENT)
      ) ===
        JSON.stringify(
          decodeSave(fixture.serialized, SIMULATION_CONTENT)
        );
    if (pageErrors.length > 0) {
      failures.push(
        `Production page emitted ${pageErrors.length} page error(s)`
      );
    }
    if (consoleErrors.length > 0) {
      failures.push(
        `Production page emitted ${consoleErrors.length} console error(s)`
      );
    }
  } catch (error) {
    failures.push(errorMessage(error));
    diagnosticScreenshot = await captureInfiniteWorldDiagnostic(
      page,
      plan.id,
      paths
    );
  } finally {
    await context.close();
  }

  return {
    id: plan.id,
    status: failures.length === 0 ? "pass" : "fail",
    plan,
    initialUrl,
    frames: frames.map(({ record }) => record),
    comparisons,
    installedFixtureByteIdentical,
    installedFixtureSemanticUnchanged,
    installedFixtureSha256,
    pageErrors,
    consoleErrors,
    failures,
    diagnosticScreenshot
  };
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}
