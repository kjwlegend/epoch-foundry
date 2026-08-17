export const INFINITE_WORLD_ORACLE_VIEWPORT = {
  width: 1_920,
  height: 1_080
} as const;

export const INFINITE_WORLD_ORACLE_DEVICE_SCALE_FACTOR = 1;
export const INFINITE_WORLD_ORACLE_CELL_SIZE = 56;
export const INFINITE_WORLD_ORACLE_GUTTER_PX = 2;
export const INFINITE_WORLD_ORACLE_PAN_CELLS = 5;
export const INFINITE_WORLD_ORACLE_CORE_HEIGHT_CELLS = 5;
export const INFINITE_WORLD_ORACLE_MIN_OVERLAP_CELLS = 8;

export const INFINITE_WORLD_ORACLE_ZOOMS = [
  0.5,
  1,
  1.8
] as const;

export type InfiniteWorldOracleZoom =
  (typeof INFINITE_WORLD_ORACLE_ZOOMS)[number];

export interface OracleCameraCell {
  readonly x: number;
  readonly y: number;
}

export interface OracleWorldRectCells {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface InfiniteWorldSeamPlan {
  readonly id: string;
  readonly anchorId:
    | "origin-crossing"
    | "negative-far"
    | "positive-far";
  readonly zoom: InfiniteWorldOracleZoom;
  readonly cameraA: OracleCameraCell;
  readonly cameraB: OracleCameraCell;
  readonly commonWorldRect: OracleWorldRectCells;
  readonly horizontalViewportOverlapCells: number;
}

interface SeamAnchor {
  readonly id: InfiniteWorldSeamPlan["anchorId"];
  readonly cameraA: OracleCameraCell;
}

const SEAM_ANCHORS: readonly SeamAnchor[] = [
  {
    id: "origin-crossing",
    cameraA: { x: -2, y: 0 }
  },
  {
    id: "negative-far",
    cameraA: { x: -100_005, y: -100_000 }
  },
  {
    id: "positive-far",
    cameraA: { x: 100_000, y: 100_000 }
  }
];

/**
 * The five-cell shift is deliberate. A cell is 56 world pixels, so the
 * screen-space translation is 140/280/504 pixels at 0.5/1/1.8. Keeping every
 * shift integral at DPR=1 lets the gate demand exact RGBA equality instead of
 * hiding a sub-pixel mismatch behind an image-diff tolerance.
 */
export function createInfiniteWorldSeamPlans():
  readonly InfiniteWorldSeamPlan[] {
  return SEAM_ANCHORS.flatMap((anchor) =>
    INFINITE_WORLD_ORACLE_ZOOMS.map((zoom) => {
      const cameraB = {
        x: anchor.cameraA.x + INFINITE_WORLD_ORACLE_PAN_CELLS,
        y: anchor.cameraA.y
      };
      const halfHeight =
        INFINITE_WORLD_ORACLE_CORE_HEIGHT_CELLS / 2;
      return {
        id: `${anchor.id}--${zoomId(zoom)}`,
        anchorId: anchor.id,
        zoom,
        cameraA: anchor.cameraA,
        cameraB,
        commonWorldRect: {
          minX: anchor.cameraA.x,
          maxX: cameraB.x,
          minY: anchor.cameraA.y - halfHeight,
          maxY: anchor.cameraA.y + halfHeight
        },
        horizontalViewportOverlapCells:
          INFINITE_WORLD_ORACLE_VIEWPORT.width /
            (INFINITE_WORLD_ORACLE_CELL_SIZE * zoom) -
          INFINITE_WORLD_ORACLE_PAN_CELLS
      };
    })
  );
}

export interface RasterClip {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export function commonWorldRasterClip(
  plan: InfiniteWorldSeamPlan,
  camera: OracleCameraCell,
  canvas: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  },
  gutterPx = INFINITE_WORLD_ORACLE_GUTTER_PX
): RasterClip {
  if (!Number.isInteger(gutterPx) || gutterPx < 0) {
    throw new Error("Raster gutter must be a non-negative integer");
  }
  const scale = INFINITE_WORLD_ORACLE_CELL_SIZE * plan.zoom;
  const left =
    canvas.x +
    canvas.width / 2 +
    (plan.commonWorldRect.minX - camera.x) * scale;
  const top =
    canvas.y +
    canvas.height / 2 +
    (plan.commonWorldRect.minY - camera.y) * scale;
  const width =
    (plan.commonWorldRect.maxX -
      plan.commonWorldRect.minX) *
    scale;
  const height =
    (plan.commonWorldRect.maxY -
      plan.commonWorldRect.minY) *
    scale;
  const clip = {
    x: left + gutterPx,
    y: top + gutterPx,
    width: width - gutterPx * 2,
    height: height - gutterPx * 2
  };

  for (const [name, value] of Object.entries(clip)) {
    if (!Number.isFinite(value) || !isNearInteger(value)) {
      throw new Error(
        `${plan.id} ${name}=${value} is not an integer CSS pixel; exact RGBA comparison would be invalid`
      );
    }
  }
  if (clip.width <= 0 || clip.height <= 0) {
    throw new Error(`${plan.id} raster clip is empty`);
  }
  if (
    clip.x < canvas.x ||
    clip.y < canvas.y ||
    clip.x + clip.width > canvas.x + canvas.width ||
    clip.y + clip.height > canvas.y + canvas.height
  ) {
    throw new Error(
      `${plan.id} raster clip leaves the production canvas`
    );
  }
  return mapValues(clip, Math.round);
}

export function expectedCameraTransform(
  camera: OracleCameraCell,
  zoom: InfiniteWorldOracleZoom,
  screen: { readonly width: number; readonly height: number }
): { readonly worldX: number; readonly worldY: number } {
  return {
    worldX:
      screen.width / 2 -
      camera.x * INFINITE_WORLD_ORACLE_CELL_SIZE * zoom,
    worldY:
      screen.height / 2 -
      camera.y * INFINITE_WORLD_ORACLE_CELL_SIZE * zoom
  };
}

export function zoomId(zoom: InfiniteWorldOracleZoom): string {
  return `z${String(Math.round(zoom * 100)).padStart(3, "0")}`;
}

function mapValues<T extends Record<string, number>>(
  value: T,
  project: (input: number) => number
): T {
  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [key, project(item)])
  ) as T;
}

function isNearInteger(value: number): boolean {
  return Math.abs(value - Math.round(value)) <= 0.000_001;
}
