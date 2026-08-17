import {
  WORLD_SURFACE_MASK_CASE_COUNT,
  WORLD_SURFACE_MASK_VARIANTS,
  type WorldSurfaceMaskFrame,
  type WorldSurfaceMaskVariant,
  renderWorldSurfaceMaskFrame
} from "./world-surface-transition-mask-model";

export type WorldSurfaceMaskEdge =
  | "north"
  | "east"
  | "south"
  | "west";

export interface WorldSurfaceMaskTopologySignature {
  readonly foregroundComponents: number;
  readonly backgroundComponents: number;
}

export interface WorldSurfaceMaskEdgeReport {
  readonly schemaVersion: 1;
  readonly sizes: readonly number[];
  readonly horizontalComparisons: number;
  readonly verticalComparisons: number;
  readonly mismatchPixels: number;
  readonly maximumAbsoluteDelta: number;
  readonly exact: boolean;
  readonly coverageMeansBySize: Readonly<
    Record<string, readonly number[]>
  >;
  readonly visualReview: {
    readonly status: "requires-independent-review";
    readonly aliasRisk: string;
    readonly roadLikeRisk: string;
    readonly vertexFacetRisk: string;
  };
}

export function worldSurfaceMaskEdgePixels(
  frame: WorldSurfaceMaskFrame,
  edge: WorldSurfaceMaskEdge
): Uint8Array {
  const output = new Uint8Array(frame.size);
  for (let index = 0; index < frame.size; index += 1) {
    const offset = edgePixelOffset(frame.size, edge, index);
    output[index] = frame.pixels[offset] ?? 0;
  }
  return output;
}

export function worldSurfaceMaskTopologySignature(
  frame: WorldSurfaceMaskFrame
): WorldSurfaceMaskTopologySignature {
  return {
    foregroundComponents: countComponents(frame, true),
    backgroundComponents: countComponents(frame, false)
  };
}

export function buildWorldSurfaceMaskEdgeReport(
  sizes: readonly number[]
): WorldSurfaceMaskEdgeReport {
  let horizontalComparisons = 0;
  let verticalComparisons = 0;
  let mismatchPixels = 0;
  let maximumAbsoluteDelta = 0;
  const coverageMeansBySize: Record<string, number[]> = {};

  for (const size of sizes) {
    const frames = createFrameMap(size);
    const means = new Set<number>();
    for (let firstCase = 0; firstCase < WORLD_SURFACE_MASK_CASE_COUNT; firstCase += 1) {
      for (let secondCase = 0; secondCase < WORLD_SURFACE_MASK_CASE_COUNT; secondCase += 1) {
        for (const firstVariant of WORLD_SURFACE_MASK_VARIANTS) {
          for (const secondVariant of WORLD_SURFACE_MASK_VARIANTS) {
            const first = requiredFrame(frames, firstCase, firstVariant);
            const second = requiredFrame(frames, secondCase, secondVariant);
            if (
              first.corners.northEast === second.corners.northWest &&
              first.corners.southEast === second.corners.southWest
            ) {
              horizontalComparisons += 1;
              const comparison = compareEdges(first, "east", second, "west");
              mismatchPixels += comparison.mismatchPixels;
              maximumAbsoluteDelta = Math.max(
                maximumAbsoluteDelta,
                comparison.maximumAbsoluteDelta
              );
              means.add(comparison.firstMean);
            }
            if (
              first.corners.southWest === second.corners.northWest &&
              first.corners.southEast === second.corners.northEast
            ) {
              verticalComparisons += 1;
              const comparison = compareEdges(first, "south", second, "north");
              mismatchPixels += comparison.mismatchPixels;
              maximumAbsoluteDelta = Math.max(
                maximumAbsoluteDelta,
                comparison.maximumAbsoluteDelta
              );
              means.add(comparison.firstMean);
            }
          }
        }
      }
    }
    coverageMeansBySize[String(size)] = [...means].sort(
      (left, right) => left - right
    );
  }

  return {
    schemaVersion: 1,
    sizes: [...sizes],
    horizontalComparisons,
    verticalComparisons,
    mismatchPixels,
    maximumAbsoluteDelta,
    exact: mismatchPixels === 0,
    coverageMeansBySize,
    visualReview: {
      status: "requires-independent-review",
      aliasRisk:
        "The 1x preview can staircase at shallow contour angles; runtime filtering and material-composite QA remain mandatory.",
      roadLikeRisk:
        "Masks alone cannot prove that a blended contact avoids constant-width roads; all 15 material pairs still require composited H/V/corner/island/neck review.",
      vertexFacetRisk:
        "Binary corner topology can expose pointed or diamond-like turns at shared vertices; the seeded field and material composite must prove those shapes do not read as grid facets."
    }
  };
}

function createFrameMap(
  size: number
): Map<string, WorldSurfaceMaskFrame> {
  const frames = new Map<string, WorldSurfaceMaskFrame>();
  for (let caseId = 0; caseId < WORLD_SURFACE_MASK_CASE_COUNT; caseId += 1) {
    for (const variant of WORLD_SURFACE_MASK_VARIANTS) {
      const frame = renderWorldSurfaceMaskFrame(caseId, variant, size);
      frames.set(`${caseId}:${variant}`, frame);
    }
  }
  return frames;
}

function requiredFrame(
  frames: ReadonlyMap<string, WorldSurfaceMaskFrame>,
  caseId: number,
  variant: WorldSurfaceMaskVariant
): WorldSurfaceMaskFrame {
  const frame = frames.get(`${caseId}:${variant}`);
  if (!frame) throw new Error(`Missing mask frame ${caseId}:${variant}`);
  return frame;
}

function compareEdges(
  first: WorldSurfaceMaskFrame,
  firstEdge: WorldSurfaceMaskEdge,
  second: WorldSurfaceMaskFrame,
  secondEdge: WorldSurfaceMaskEdge
): {
  readonly mismatchPixels: number;
  readonly maximumAbsoluteDelta: number;
  readonly firstMean: number;
} {
  const left = worldSurfaceMaskEdgePixels(first, firstEdge);
  const right = worldSurfaceMaskEdgePixels(second, secondEdge);
  let mismatchPixels = 0;
  let maximumAbsoluteDelta = 0;
  let total = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftValue = left[index] ?? 0;
    const rightValue = right[index] ?? 0;
    const delta = Math.abs(leftValue - rightValue);
    if (delta !== 0) mismatchPixels += 1;
    maximumAbsoluteDelta = Math.max(maximumAbsoluteDelta, delta);
    total += leftValue;
  }
  return {
    mismatchPixels,
    maximumAbsoluteDelta,
    firstMean: Number((total / left.length).toFixed(6))
  };
}

function edgePixelOffset(
  size: number,
  edge: WorldSurfaceMaskEdge,
  index: number
): number {
  switch (edge) {
    case "north":
      return index;
    case "east":
      return index * size + size - 1;
    case "south":
      return (size - 1) * size + index;
    case "west":
      return index * size;
  }
}

function countComponents(
  frame: WorldSurfaceMaskFrame,
  foreground: boolean
): number {
  const visited = new Uint8Array(frame.pixels.length);
  let components = 0;
  for (let offset = 0; offset < frame.pixels.length; offset += 1) {
    if (visited[offset] === 1 || isForeground(frame.pixels[offset] ?? 0) !== foreground) {
      continue;
    }
    components += 1;
    const queue = [offset];
    visited[offset] = 1;
    while (queue.length > 0) {
      const current = queue.pop();
      if (current === undefined) break;
      const x = current % frame.size;
      const y = Math.floor(current / frame.size);
      const neighbors = [
        x > 0 ? current - 1 : -1,
        x + 1 < frame.size ? current + 1 : -1,
        y > 0 ? current - frame.size : -1,
        y + 1 < frame.size ? current + frame.size : -1
      ];
      for (const neighbor of neighbors) {
        if (
          neighbor >= 0 &&
          visited[neighbor] === 0 &&
          isForeground(frame.pixels[neighbor] ?? 0) === foreground
        ) {
          visited[neighbor] = 1;
          queue.push(neighbor);
        }
      }
    }
  }
  return components;
}

function isForeground(value: number): boolean {
  return value >= 128;
}
