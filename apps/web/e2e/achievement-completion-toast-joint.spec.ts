import { join } from "node:path";
import {
  expect,
  test,
  type ElementHandle,
  type Page,
  type TestInfo
} from "@playwright/test";
import { PNG } from "pngjs";
import { chooseBuildingFromCatalog } from "./build-catalog-actions";
import { worldCellCenter } from "./world-canvas-actions";

test.describe.configure({ mode: "serial", timeout: 120_000 });

for (const density of [1, 2] as const) {
  test.describe(`achievement toast repaired joint at DPR${density}`, () => {
    test.use({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: density
    });

    for (const width of [440, 320] as const) {
      test(
        `keeps the badge/body corridor opaque at ${width}px`,
        async ({ page }, testInfo) => {
          await page.goto("/play?intent=new");
          const canvas = page.locator('canvas[data-world-ready="true"]');
          await expect(canvas).toBeVisible({ timeout: 20_000 });
          const contract = await readJointContract(page);
          await chooseBuildingFromCatalog(page, "运输轨");
          const placement = await worldCellCenter(page, { x: -5, y: 0 });
          await page.mouse.click(placement.x, placement.y);

          const toast = await page.waitForSelector(
            '[data-testid="achievement-completion-toast"]',
            { state: "visible", timeout: 5_000 }
          );
          const snapshot = await snapshotToastForAlphaCapture(toast, width);
          expect(snapshot.density).toBe(`${density}x`);
          const state = snapshot.state;
          expect(state).toMatchObject({
            width: contract.preferredWidth,
            height: contract.height,
            slice: contract.sliceByDensity[`${density}x`],
            widthLogical: contract.widthLogical,
            badge: {
              left: contract.badgeLeft,
              top: contract.badgeTop,
              width: contract.badgeWidth,
              height: contract.badgeHeight
            },
            copyLeft: contract.copyLeft,
            badgeToCopyGap: contract.copyLeft -
              (contract.badgeLeft + contract.badgeWidth)
          });
          expect(state.badgeToCopyGap).toBeGreaterThanOrEqual(12);

          const evidenceToast = page.getByTestId(
            "achievement-completion-toast-evidence"
          );
          const png = PNG.sync.read(await evidenceToast.screenshot({
            animations: "allow",
            omitBackground: true,
            path: evidencePath(testInfo, density, width)
          }));
          expect(png.width).toBe(width * density);
          expect(png.height).toBe(contract.height * density);
          expect(corridorMetrics(
            png,
            contract.jointCorridor,
            density
          )).toEqual({
            transparentPixelCount: 0,
            minimumAlpha: 255,
            longestTransparentRunPx: 0
          });
        }
      );
    }
  });
}

interface JointContract {
  readonly preferredWidth: number;
  readonly height: number;
  readonly sliceByDensity: Readonly<Record<"1x" | "2x", string>>;
  readonly widthLogical: string;
  readonly badgeLeft: number;
  readonly badgeTop: number;
  readonly badgeWidth: number;
  readonly badgeHeight: number;
  readonly copyLeft: number;
  readonly jointCorridor: readonly [number, number, number, number];
}

async function readJointContract(page: Page): Promise<JointContract> {
  return page.evaluate(async () => {
    const response = await fetch(
      "/assets/manifests/v5-achievement-completion-toast-v1.json",
      { cache: "no-store" }
    );
    if (!response.ok) throw new Error("Achievement toast manifest unavailable");
    const manifest = await response.json() as {
      readonly runtimeLayoutContract: {
        readonly pane: {
          readonly preferredInlineSizePx: number;
          readonly blockSizePx: number;
        };
        readonly nineSlice: {
          readonly cssBorderImageSliceSourcePxByDensity: {
            readonly "1x": readonly number[];
            readonly "2x": readonly number[];
          };
          readonly cssBorderImageWidthLogicalPx: readonly number[];
        };
        readonly layersBackToFront: readonly {
          readonly role: string;
          readonly topLeft?: readonly number[];
          readonly size?: readonly number[];
          readonly insets?: readonly number[];
        }[];
      };
      readonly shellJointRepair: {
        readonly pixelAcceptance: {
          readonly jointCorridorLogicalBox: readonly [number, number, number, number];
        };
      };
    };
    const layout = manifest.runtimeLayoutContract;
    const badge = layout.layersBackToFront.find(({ role }) =>
      role === "badge-base"
    );
    const copy = layout.layersBackToFront.find(({ role }) =>
      role === "code-owned-copy"
    );
    if (!badge?.topLeft || !badge.size || !copy?.insets) {
      throw new Error("Achievement toast joint geometry unavailable");
    }
    return {
      preferredWidth: layout.pane.preferredInlineSizePx,
      height: layout.pane.blockSizePx,
      sliceByDensity: {
        "1x": layout.nineSlice.cssBorderImageSliceSourcePxByDensity["1x"]
          .join(" "),
        "2x": layout.nineSlice.cssBorderImageSliceSourcePxByDensity["2x"]
          .join(" ")
      },
      widthLogical: layout.nineSlice.cssBorderImageWidthLogicalPx
        .map((value) => `${value}px`).join(" "),
      badgeLeft: badge.topLeft[0]!,
      badgeTop: badge.topLeft[1]!,
      badgeWidth: badge.size[0]!,
      badgeHeight: badge.size[1]!,
      copyLeft: copy.insets[0]!,
      jointCorridor:
        manifest.shellJointRepair.pixelAcceptance.jointCorridorLogicalBox
    };
  });
}

async function snapshotToastForAlphaCapture(
  toast: ElementHandle<Element>,
  width: 320 | 440
): Promise<{
  readonly density: string | null;
  readonly state: {
    readonly width: number;
    readonly height: number;
    readonly slice: string;
    readonly widthLogical: string;
    readonly badge: {
      readonly left: number;
      readonly top: number;
      readonly width: number;
      readonly height: number;
    };
    readonly copyLeft: number;
    readonly badgeToCopyGap: number;
  };
}> {
  return toast.evaluate((root, inlineSize) => {
    const element = root as HTMLElement;
    const rootBox = element.getBoundingClientRect();
    const computed = getComputedStyle(element);
    const badge = element.querySelector<HTMLElement>(
      ".achievement-completion-toast-badge-base"
    );
    const copy = element.querySelector<HTMLElement>(
      ".achievement-completion-toast-copy"
    );
    if (!badge || !copy) throw new Error("Achievement toast joint layers missing");
    const badgeBox = badge.getBoundingClientRect();
    const copyBox = copy.getBoundingClientRect();
    const state = {
      width: Math.round(rootBox.width),
      height: Math.round(rootBox.height),
      slice: computed.getPropertyValue("--achievement-toast-shell-slice").trim(),
      widthLogical: computed.getPropertyValue("--achievement-toast-shell-width")
        .trim(),
      badge: {
        left: Math.round(badgeBox.left - rootBox.left),
        top: Math.round(badgeBox.top - rootBox.top),
        width: Math.round(badgeBox.width),
        height: Math.round(badgeBox.height)
      },
      copyLeft: Math.round(copyBox.left - rootBox.left),
      badgeToCopyGap: Math.round(copyBox.left - badgeBox.right)
    };
    const sourceStack = element.parentElement;
    if (!sourceStack) throw new Error("Achievement toast stack missing");
    const stackClone = sourceStack.cloneNode(true) as HTMLElement;
    const clone = stackClone.querySelector<HTMLElement>(
      '[data-testid="achievement-completion-toast"]'
    );
    if (!clone) throw new Error("Achievement toast evidence clone missing");
    clone.setAttribute("data-testid", "achievement-completion-toast-evidence");
    clone.style.position = "fixed";
    clone.style.inset = "0 auto auto 0";
    clone.style.transform = "none";
    clone.style.inlineSize = `${inlineSize}px`;
    clone.style.minInlineSize = `${inlineSize}px`;
    clone.style.maxInlineSize = `${inlineSize}px`;
    document.body.append(stackClone);
    document.body.querySelectorAll<HTMLElement>("*").forEach((candidate) => {
      if (candidate !== stackClone && !stackClone.contains(candidate)) {
        candidate.style.visibility = "hidden";
      }
    });
    const style = document.createElement("style");
    style.textContent = `
      html, body {
        background: transparent !important;
        background-image: none !important;
      }
      body::before, body::after {
        display: none !important;
        content: none !important;
      }
      .achievement-completion-toast-pane {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
      }
    `;
    document.head.append(style);
    return { density: element.dataset.density ?? null, state };
  }, width);
}

function corridorMetrics(
  png: PNG,
  logicalBox: readonly [number, number, number, number],
  density: 1 | 2
) {
  const [left, top, right, bottom] = logicalBox.map(
    (value) => value * density
  );
  let transparentPixelCount = 0;
  let minimumAlpha = 255;
  let longestTransparentRunPx = 0;
  for (let y = top!; y < bottom!; y += 1) {
    let transparentRun = 0;
    for (let x = left!; x < right!; x += 1) {
      const alpha = png.data[(png.width * y + x) * 4 + 3]!;
      minimumAlpha = Math.min(minimumAlpha, alpha);
      if (alpha <= 12) {
        transparentPixelCount += 1;
        transparentRun += 1;
        longestTransparentRunPx = Math.max(
          longestTransparentRunPx,
          transparentRun
        );
      } else {
        transparentRun = 0;
      }
    }
  }
  return { transparentPixelCount, minimumAlpha, longestTransparentRunPx };
}

function evidencePath(
  testInfo: TestInfo,
  density: 1 | 2,
  width: 320 | 440
): string {
  const filename = `achievement-toast-joint-${width}px-dpr${density}.png`;
  const evidenceDirectory = process.env.ACHIEVEMENT_TOAST_EVIDENCE_DIR;
  return evidenceDirectory
    ? join(evidenceDirectory, filename)
    : testInfo.outputPath(filename);
}
