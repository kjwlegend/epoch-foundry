import type { Page } from "@playwright/test";
import {
  INFINITE_WORLD_ORACLE_CELL_SIZE,
  INFINITE_WORLD_ORACLE_VIEWPORT,
  expectedCameraTransform,
  type InfiniteWorldOracleZoom,
  type OracleCameraCell,
  type RasterClip
} from "./infinite-world-seam-plan";

export const INFINITE_WORLD_CANVAS_ISOLATION_CSS = `
.game-shell > :not(.canvas-host) {
  visibility: hidden !important;
}
.canvas-host::after {
  display: none !important;
}
`;

export interface InfiniteWorldBrowserAuthority {
  readonly tick: number;
  readonly presentation: string;
  readonly pausedMarkerText: string;
  readonly camera: {
    readonly cellX: number;
    readonly cellY: number;
    readonly zoom: number;
    readonly worldX: number;
    readonly worldY: number;
  };
  readonly screen: {
    readonly width: number;
    readonly height: number;
  };
  readonly canvas: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
}

export async function waitForInfiniteWorldReady(
  page: Page
): Promise<void> {
  await page.locator("canvas").waitFor({ state: "visible" });
  await page.waitForFunction(
    () =>
      document.documentElement.dataset.visualQaReady === "true" &&
      document.querySelector("canvas")?.dataset.worldReady === "true"
  );
}

/**
 * Every field is read from the real production page. Camera center and zoom
 * are strict equality checks because the URL contract exposes those exact
 * values; a missing or approximate fallback is an invalid capture.
 */
export async function assertInfiniteWorldBrowserAuthority(
  page: Page,
  expectedCamera: OracleCameraCell,
  expectedZoom: InfiniteWorldOracleZoom,
  expectedTick: number
): Promise<InfiniteWorldBrowserAuthority> {
  const root = page.locator("html");
  const canvas = page.locator("canvas");
  const marker = page.getByTestId("simulation-paused-status");
  await marker.waitFor({ state: "visible" });
  if ((await marker.count()) !== 1) {
    throw new Error(
      "Infinite-world evidence requires the real visible paused marker"
    );
  }
  if ((await page.getByTestId("pause-menu").count()) !== 0) {
    throw new Error(
      "World-capture presentation unexpectedly rendered the pause menu"
    );
  }
  const presentation =
    (await root.getAttribute("data-visual-qa-presentation")) ?? "";
  if (presentation !== "world-capture") {
    throw new Error(
      `Infinite-world capture loaded ${presentation || "no"} presentation`
    );
  }
  const tick = Number(
    await root.getAttribute("data-visual-qa-tick")
  );
  if (tick !== expectedTick) {
    throw new Error(
      `Infinite-world capture tick ${tick}, expected ${expectedTick}`
    );
  }
  const dataset = await canvas.evaluate((element) => ({
    worldReady: element.dataset.worldReady ?? null,
    cellX: Number(element.dataset.cameraCellX),
    cellY: Number(element.dataset.cameraCellY),
    zoom: Number(element.dataset.worldZoom),
    worldX: Number(element.dataset.worldX),
    worldY: Number(element.dataset.worldY),
    screenWidth: Number(element.dataset.screenWidth),
    screenHeight: Number(element.dataset.screenHeight)
  }));
  if (dataset.worldReady !== "true") {
    throw new Error("Production Pixi canvas is not world-ready");
  }
  if (
    dataset.cellX !== expectedCamera.x ||
    dataset.cellY !== expectedCamera.y ||
    dataset.zoom !== expectedZoom
  ) {
    throw new Error(
      `Camera authority mismatch: ${JSON.stringify({
        actual: {
          x: dataset.cellX,
          y: dataset.cellY,
          zoom: dataset.zoom
        },
        expected: {
          ...expectedCamera,
          zoom: expectedZoom
        }
      })}`
    );
  }
  if (
    dataset.screenWidth !== INFINITE_WORLD_ORACLE_VIEWPORT.width ||
    dataset.screenHeight !== INFINITE_WORLD_ORACLE_VIEWPORT.height
  ) {
    throw new Error(
      `Pixi screen ${dataset.screenWidth}x${dataset.screenHeight}, expected ${INFINITE_WORLD_ORACLE_VIEWPORT.width}x${INFINITE_WORLD_ORACLE_VIEWPORT.height}`
    );
  }
  const expectedTransform = expectedCameraTransform(
    expectedCamera,
    expectedZoom,
    INFINITE_WORLD_ORACLE_VIEWPORT
  );
  if (
    dataset.worldX !== expectedTransform.worldX ||
    dataset.worldY !== expectedTransform.worldY
  ) {
    throw new Error(
      `Camera transform mismatch: ${JSON.stringify({
        actual: { x: dataset.worldX, y: dataset.worldY },
        expected: expectedTransform
      })}`
    );
  }
  const bounds = await canvas.boundingBox();
  if (!bounds) {
    throw new Error("Production Pixi canvas has no browser bounds");
  }
  if (
    bounds.width !== INFINITE_WORLD_ORACLE_VIEWPORT.width ||
    bounds.height !== INFINITE_WORLD_ORACLE_VIEWPORT.height
  ) {
    throw new Error(
      `Canvas CSS bounds ${bounds.width}x${bounds.height}, expected ${INFINITE_WORLD_ORACLE_VIEWPORT.width}x${INFINITE_WORLD_ORACLE_VIEWPORT.height}`
    );
  }
  return {
    tick,
    presentation,
    pausedMarkerText: (await marker.innerText()).trim(),
    camera: {
      cellX: dataset.cellX,
      cellY: dataset.cellY,
      zoom: dataset.zoom,
      worldX: dataset.worldX,
      worldY: dataset.worldY
    },
    screen: {
      width: dataset.screenWidth,
      height: dataset.screenHeight
    },
    canvas: bounds
  };
}

export async function panInfiniteWorldCamera(
  page: Page,
  from: OracleCameraCell,
  to: OracleCameraCell,
  zoom: InfiniteWorldOracleZoom,
  expectedTick: number
): Promise<InfiniteWorldBrowserAuthority> {
  const before = await assertInfiniteWorldBrowserAuthority(
    page,
    from,
    zoom,
    expectedTick
  );
  const scaleX = before.screen.width / before.canvas.width;
  const scaleY = before.screen.height / before.canvas.height;
  const pointerDeltaX =
    -((to.x - from.x) * INFINITE_WORLD_ORACLE_CELL_SIZE * zoom) /
    scaleX;
  const pointerDeltaY =
    -((to.y - from.y) * INFINITE_WORLD_ORACLE_CELL_SIZE * zoom) /
    scaleY;
  if (
    !Number.isInteger(pointerDeltaX) ||
    !Number.isInteger(pointerDeltaY)
  ) {
    throw new Error(
      `Camera pan would use fractional CSS pixels (${pointerDeltaX},${pointerDeltaY})`
    );
  }
  const start = {
    x: before.canvas.x + before.canvas.width / 2,
    y: before.canvas.y + before.canvas.height / 2
  };
  const end = {
    x: start.x + pointerDeltaX,
    y: start.y + pointerDeltaY
  };
  if (
    end.x <= before.canvas.x ||
    end.x >= before.canvas.x + before.canvas.width ||
    end.y <= before.canvas.y ||
    end.y >= before.canvas.y + before.canvas.height
  ) {
    throw new Error("Exact camera pan leaves the production canvas");
  }

  await page.mouse.move(start.x, start.y);
  await page.mouse.down({ button: "middle" });
  await page.mouse.move(end.x, end.y);
  await page.mouse.up({ button: "middle" });
  // The pan pointer must not become a placement/inspection hover in the
  // evidence frame. Clear it through the production pointer-leave path after
  // capture is released; this changes presentation input only, never the
  // camera, simulation, or fixture.
  await page.locator("canvas").dispatchEvent("pointerleave", {
    pointerId: 1,
    pointerType: "mouse"
  });
  await page.waitForFunction(
    ({ x, y, expectedZoom }) => {
      const element = document.querySelector("canvas");
      return (
        Number(element?.dataset.cameraCellX) === x &&
        Number(element?.dataset.cameraCellY) === y &&
        Number(element?.dataset.worldZoom) === expectedZoom
      );
    },
    { x: to.x, y: to.y, expectedZoom: zoom }
  );
  return assertInfiniteWorldBrowserAuthority(
    page,
    to,
    zoom,
    expectedTick
  );
}

export async function captureIsolatedWorldCrop(
  page: Page,
  clip: RasterClip,
  absolutePath: string
): Promise<Buffer> {
  const beforeTick = await page
    .locator("html")
    .getAttribute("data-visual-qa-tick");
  const style = await page.addStyleTag({
    content: INFINITE_WORLD_CANVAS_ISOLATION_CSS
  });
  let screenshot: Buffer;
  try {
    screenshot = await page.screenshot({
      path: absolutePath,
      clip,
      animations: "disabled",
      caret: "hide",
      scale: "css"
    });
  } finally {
    await style.evaluate((element) => {
      element.parentNode?.removeChild(element);
    });
  }
  const afterTick = await page
    .locator("html")
    .getAttribute("data-visual-qa-tick");
  if (beforeTick !== afterTick) {
    throw new Error(
      `Simulation tick drifted while isolating Pixi raster: ${String(
        beforeTick
      )} -> ${String(afterTick)}`
    );
  }
  return screenshot;
}
