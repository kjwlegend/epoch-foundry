import type { Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  exportOfficialCanvas,
  waitOfficialBrowserTime
} from "./capture-shapez-official-reference-canvas";
import {
  comparePng,
  findNeutralResourceCell,
  type PixelCrop
} from "./capture-shapez-official-reference-metrics";
import {
  BELT_TOOL_POINT,
  EXTRACTOR_TOOL_POINT,
  waitForPublicIconHitTarget
} from "./capture-shapez-official-reference-public-ui";
import type {
  OfficialSceneSetupEvidence,
  PublicUiReadinessEvidence
} from "./capture-shapez-official-reference-types";

const POINTER_REST = { x: 720, y: 720 } as const;

export interface OfficialSceneSetupResult {
  readonly evidence: OfficialSceneSetupEvidence;
  readonly settledCanvasBytes: Buffer;
}

export async function buildOfficialExtractionScene(
  page: Page,
  mainCanvasIndex: number,
  menuButtonCount: number,
  readiness: PublicUiReadinessEvidence,
  stagingRoot: string
): Promise<OfficialSceneSetupResult> {
  const captureRoot = path.join(stagingRoot, "private", "source-captures");
  await mkdir(captureRoot, { recursive: true });
  const beforeExtractor = await exportOfficialCanvas(page, mainCanvasIndex);
  const resourceCell = findNeutralResourceCell(beforeExtractor);
  const beltStart = { x: resourceCell.x, y: resourceCell.y - 50 };
  const beltTurn = { x: resourceCell.x, y: resourceCell.y - 250 };
  const beltEnd = {
    x: Math.min(845, resourceCell.x + 250),
    y: resourceCell.y - 250
  };

  const extractorToolHitTarget = await waitForPublicIconHitTarget(
    page,
    EXTRACTOR_TOOL_POINT
  );
  await page.mouse.click(
    EXTRACTOR_TOOL_POINT.x,
    EXTRACTOR_TOOL_POINT.y,
    { delay: 100 }
  );
  await waitOfficialBrowserTime(page, 300);
  await page.mouse.click(resourceCell.x, resourceCell.y, { delay: 100 });
  await waitOfficialBrowserTime(page, 500);
  const afterExtractor = await exportOfficialCanvas(page, mainCanvasIndex);
  const extractorDifference = comparePng(beforeExtractor, afterExtractor, {
    x: resourceCell.x - 35,
    y: resourceCell.y - 35,
    width: 70,
    height: 70
  });
  if (extractorDifference.mismatchRatio < 0.03) {
    await Promise.all([
      writeFile(
        path.join(captureRoot, "blocked-before-extractor.png"),
        beforeExtractor
      ),
      writeFile(
        path.join(captureRoot, "blocked-after-resource-click.png"),
        afterExtractor
      )
    ]);
    throw new Error(
      "Visible extractor placement was not confirmed " +
        `(${extractorDifference.mismatchRatio}); ` +
        `resource=${JSON.stringify(resourceCell)}; ` +
        `hit=${JSON.stringify(extractorToolHitTarget)}`
    );
  }

  const beltToolHitTarget = await waitForPublicIconHitTarget(
    page,
    BELT_TOOL_POINT
  );
  await page.mouse.click(BELT_TOOL_POINT.x, BELT_TOOL_POINT.y, { delay: 100 });
  await page.mouse.move(beltStart.x, beltStart.y);
  await page.mouse.down();
  await page.mouse.move(beltTurn.x, beltTurn.y, { steps: 12 });
  await page.mouse.move(beltEnd.x, beltEnd.y, { steps: 16 });
  await page.mouse.up();
  await page.keyboard.press("Escape");
  await page.mouse.move(POINTER_REST.x, POINTER_REST.y);
  await waitOfficialBrowserTime(page, 700);
  const afterBelt = await exportOfficialCanvas(page, mainCanvasIndex);
  const motionRegion = routeCrop(beltStart, beltTurn, beltEnd);
  const beltDifference = comparePng(
    afterExtractor,
    afterBelt,
    motionRegion
  );
  if (beltDifference.mismatchRatio < 0.01) {
    await Promise.all([
      writeFile(
        path.join(captureRoot, "blocked-after-extractor.png"),
        afterExtractor
      ),
      writeFile(
        path.join(captureRoot, "blocked-after-belt-drag.png"),
        afterBelt
      )
    ]);
    throw new Error(
      "Visible belt placement was not confirmed " +
        `(${beltDifference.mismatchRatio}); ` +
        `route=${JSON.stringify({ beltStart, beltTurn, beltEnd })}; ` +
        `hit=${JSON.stringify(beltToolHitTarget)}`
    );
  }

  return {
    settledCanvasBytes: afterBelt,
    evidence: {
      menuButtonCount,
      mainCanvasIndex,
      publicUiReadiness: readiness,
      extractorToolHitTarget,
      beltToolHitTarget,
      resourceCellPixelTarget: resourceCell,
      extractorPlacementPixelDifference: extractorDifference,
      beltPlacementPixelDifference: beltDifference,
      motionRegion,
      actions: [
        {
          action: "click",
          target: "visible-start-game-button",
          selectorContract: "role=button; accessible-name=开始游戏"
        },
        {
          action: "click",
          target: "tutorial-highlighted-extractor-tool",
          point: EXTRACTOR_TOOL_POINT
        },
        {
          action: "click",
          target: "pixel-detected-visible-round-resource-cell",
          point: { x: resourceCell.x, y: resourceCell.y },
          detectorEvidence: resourceCell
        },
        {
          action: "click",
          target: "tutorial-highlighted-belt-tool",
          point: BELT_TOOL_POINT
        },
        {
          action: "drag",
          target: "visible-world-canvas",
          points: [beltStart, beltTurn, beltEnd]
        },
        {
          action: "keypress",
          target: "visible-stop-placement-control",
          key: "Escape"
        }
      ],
      internalStateAccessed: false
    }
  };
}

function routeCrop(
  ...points: readonly { readonly x: number; readonly y: number }[]
): PixelCrop {
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs) - 38;
  const minY = Math.min(...ys) - 38;
  return {
    x: minX,
    y: minY,
    width: Math.max(...xs) - minX + 38,
    height: Math.max(...ys) - minY + 38
  };
}
