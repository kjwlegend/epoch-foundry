import type { Page } from "@playwright/test";
import { OFFICIAL_VIEWPORT } from "./capture-shapez-official-reference-canvas";
import type {
  PublicHitTarget,
  PublicUiReadinessEvidence,
  PublicUiSnapshot
} from "./capture-shapez-official-reference-types";

export const EXTRACTOR_TOOL_POINT = { x: 665, y: 847 } as const;
export const BELT_TOOL_POINT = { x: 499, y: 847 } as const;
const WORLD_PROBE_POINT = { x: 720, y: 600 } as const;
const POLLING_INTERVAL_MS = 100;
const STABLE_CHECKS_REQUIRED = 4;
const READY_TIMEOUT_MS = 45_000;

export class OfficialPublicUiReadinessError extends Error {
  readonly stateChanges: readonly PublicUiSnapshot[];
  readonly finalSnapshot: PublicUiSnapshot;

  constructor(
    message: string,
    stateChanges: readonly PublicUiSnapshot[],
    finalSnapshot: PublicUiSnapshot
  ) {
    super(message);
    this.name = "OfficialPublicUiReadinessError";
    this.stateChanges = stateChanges;
    this.finalSnapshot = finalSnapshot;
  }
}

export async function selectSimplifiedChineseAndStart(
  page: Page
): Promise<number> {
  const simplifiedChinese = page.getByText("简体中文", { exact: true });
  if (await simplifiedChinese.isVisible().catch(() => false)) {
    await simplifiedChinese.click();
  }
  const startGame = page.getByRole("button", {
    name: "开始游戏",
    exact: true
  });
  await startGame.waitFor({ state: "visible", timeout: 45_000 });
  const menuButtonCount = await page.locator("button:visible").count();
  await startGame.click();
  return menuButtonCount;
}

export async function waitForOfficialPublicUiReady(
  page: Page
): Promise<PublicUiReadinessEvidence> {
  const startedAt = Date.now();
  const stateChanges: PublicUiSnapshot[] = [];
  let previousSignature = "";
  let stableChecks = 0;
  let finalSnapshot = await capturePublicUiSnapshot(page, 0);

  while (Date.now() - startedAt < READY_TIMEOUT_MS) {
    finalSnapshot = await capturePublicUiSnapshot(
      page,
      Date.now() - startedAt
    );
    const signature = snapshotSignature(finalSnapshot);
    if (signature !== previousSignature) {
      stateChanges.push(finalSnapshot);
      previousSignature = signature;
    }
    if (isOfficialPublicUiReady(finalSnapshot)) stableChecks += 1;
    else stableChecks = 0;
    if (stableChecks >= STABLE_CHECKS_REQUIRED) {
      return {
        readyAfterMs: finalSnapshot.elapsedMs,
        stableChecksRequired: STABLE_CHECKS_REQUIRED,
        pollingIntervalMs: POLLING_INTERVAL_MS,
        stateChanges,
        finalSnapshot
      };
    }
    await page.waitForTimeout(POLLING_INTERVAL_MS);
  }

  throw new OfficialPublicUiReadinessError(
    "Official public UI did not become stably interactive within " +
      `${READY_TIMEOUT_MS}ms; final=${snapshotSignature(finalSnapshot)}`,
    stateChanges,
    finalSnapshot
  );
}

export function isOfficialPublicUiReady(
  snapshot: PublicUiSnapshot
): boolean {
  return (
    snapshot.bodyId === "state_InGameState" &&
    snapshot.bodyClassTokens.includes("gameState") &&
    snapshot.bodyClassTokens.includes("arrived") &&
    snapshot.bodyClassTokens.includes("active") &&
    snapshot.viewportCanvasCount === 1 &&
    snapshot.visibleLoadingOverlays.length === 0 &&
    snapshot.toolHitTarget?.tagName === "div" &&
    snapshot.toolHitTarget.classTokens.includes("icon") &&
    snapshot.worldHitTarget?.tagName === "canvas" &&
    snapshot.toolHitTarget.visible &&
    snapshot.worldHitTarget.visible
  );
}

export async function capturePublicUiSnapshot(
  page: Page,
  elapsedMs: number
): Promise<PublicUiSnapshot> {
  return page.evaluate(
    ({ elapsed, viewport, toolPoint, worldPoint }) => {
      const hitTargets = [
        document.elementFromPoint(toolPoint.x, toolPoint.y),
        document.elementFromPoint(worldPoint.x, worldPoint.y)
      ].map((element) => {
        if (!(element instanceof HTMLElement)) return null;
        const rect = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return {
          tagName: element.tagName.toLowerCase(),
          id: element.id,
          classTokens: Array.from(element.classList),
          role: element.getAttribute("role"),
          ariaLabel: element.getAttribute("aria-label"),
          textPreview: (element.innerText || element.textContent || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 160),
          rect: {
            x: rect.x,
            y: rect.y,
            width: rect.width,
            height: rect.height
          },
          visible:
            rect.width > 0 && rect.height > 0 && style.display !== "none" &&
            style.visibility !== "hidden" && Number(style.opacity) > 0,
          pointerEvents: style.pointerEvents,
          zIndex: style.zIndex
        };
      });
      const visibleLoadingOverlays = Array.from(
        document.querySelectorAll(".gameLoadingOverlay")
      ).map((element) => {
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        return {
          classTokens: Array.from(element.classList),
          textPreview: (element.textContent || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 160),
          visible:
            rect.width > 0 && rect.height > 0 && style.display !== "none" &&
            style.visibility !== "hidden" && Number(style.opacity) > 0,
          pointerEvents: style.pointerEvents,
          opacity: style.opacity,
          zIndex: style.zIndex
        };
      }).filter((overlay) => overlay.visible);
      let viewportCanvasCount = 0;
      for (const canvas of document.querySelectorAll("canvas")) {
        const rect = canvas.getBoundingClientRect();
        if (
          canvas.width === viewport.width && canvas.height === viewport.height &&
          rect.width === viewport.width && rect.height === viewport.height
        ) viewportCanvasCount += 1;
      }
      return {
        elapsedMs: elapsed,
        bodyId: document.body.id,
        bodyClassTokens: Array.from(document.body.classList),
        viewportCanvasCount,
        visibleLoadingOverlays,
        toolHitTarget: hitTargets[0] ?? null,
        worldHitTarget: hitTargets[1] ?? null
      };
    },
    {
      elapsed: elapsedMs,
      viewport: OFFICIAL_VIEWPORT,
      toolPoint: EXTRACTOR_TOOL_POINT,
      worldPoint: WORLD_PROBE_POINT
    }
  );
}

export async function inspectPublicHitTarget(
  page: Page,
  point: { readonly x: number; readonly y: number }
): Promise<PublicHitTarget> {
  const target = await page.evaluate(({ x, y }) => {
    const element = document.elementFromPoint(x, y);
    if (!(element instanceof HTMLElement)) return null;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return {
      tagName: element.tagName.toLowerCase(),
      id: element.id,
      classTokens: Array.from(element.classList),
      role: element.getAttribute("role"),
      ariaLabel: element.getAttribute("aria-label"),
      textPreview: (element.innerText || element.textContent || "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 160),
      rect: {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height
      },
      visible:
        rect.width > 0 && rect.height > 0 && style.display !== "none" &&
        style.visibility !== "hidden" && Number(style.opacity) > 0,
      pointerEvents: style.pointerEvents,
      zIndex: style.zIndex
    };
  }, point);
  if (!target || !target.visible) {
    throw new Error(`No visible public UI target at ${point.x},${point.y}`);
  }
  return target;
}

export async function waitForPublicIconHitTarget(
  page: Page,
  point: { readonly x: number; readonly y: number }
): Promise<PublicHitTarget> {
  await page.waitForFunction(({ x, y }) => {
    const overlayVisible = Array.from(
      document.querySelectorAll(".gameLoadingOverlay")
    ).some((element) => {
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return (
        rect.width > 0 && rect.height > 0 && style.display !== "none" &&
        style.visibility !== "hidden" && Number(style.opacity) > 0
      );
    });
    const target = document.elementFromPoint(x, y);
    return (
      !overlayVisible && target instanceof HTMLElement &&
      target.classList.contains("icon")
    );
  }, point, { polling: "raf", timeout: 15_000 });
  return inspectPublicHitTarget(page, point);
}

function snapshotSignature(snapshot: PublicUiSnapshot): string {
  return JSON.stringify({ ...snapshot, elapsedMs: 0 });
}
