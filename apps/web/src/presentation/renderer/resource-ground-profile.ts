import type { ResourceNodeId } from "@fluxloom/sim";

export type ResourceGroundVisualKind =
  | "root-crown"
  | "strata-slab"
  | "forked-vein"
  | "compressed-band"
  | "survey-fan";

export interface ResourceGroundProfile {
  readonly visualKind: ResourceGroundVisualKind;
  readonly points: readonly (readonly [number, number])[];
  readonly radiusX: number;
  readonly radiusY: number;
  readonly rotation: number;
}

export function resourceGroundProfile(
  resourceNodeId: ResourceNodeId
): ResourceGroundProfile {
  if (resourceNodeId === "resource-node.forest") {
    return {
      visualKind: "root-crown",
      points: [
        [-1, 0],
        [-0.72, -0.48],
        [-0.28, -0.92],
        [0.05, -0.58],
        [0.48, -0.86],
        [0.92, -0.32],
        [0.68, 0.08],
        [1, 0.52],
        [0.32, 0.62],
        [-0.1, 0.9],
        [-0.42, 0.58],
        [-0.9, 0.45]
      ],
      radiusX: 51,
      radiusY: 45,
      rotation: 0
    };
  }
  if (resourceNodeId === "resource-node.copper-vein") {
    return {
      visualKind: "forked-vein",
      points: [
        [-1, -0.24],
        [-0.38, -0.55],
        [0.04, -0.26],
        [0.58, -0.72],
        [1, -0.28],
        [0.7, 0.22],
        [0.22, 0.48],
        [-0.28, 0.2],
        [-0.76, 0.55]
      ],
      radiusX: 60,
      radiusY: 31,
      rotation: -0.56
    };
  }
  if (resourceNodeId === "resource-node.coal-layer") {
    return {
      visualKind: "compressed-band",
      points: [
        [-1, -0.42],
        [-0.55, -0.7],
        [-0.12, -0.48],
        [0.36, -0.74],
        [1, -0.38],
        [0.82, 0.38],
        [0.22, 0.56],
        [-0.3, 0.42],
        [-0.78, 0.68]
      ],
      radiusX: 59,
      radiusY: 32,
      rotation: 0.04
    };
  }
  if (resourceNodeId === "resource-node.gold-surface") {
    return {
      visualKind: "survey-fan",
      points: [
        [-0.82, -0.12],
        [-0.34, -0.92],
        [0.12, -0.58],
        [0.74, -0.82],
        [1, -0.04],
        [0.5, 0.36],
        [0.22, 1],
        [-0.3, 0.58],
        [-0.94, 0.72]
      ],
      radiusX: 43,
      radiusY: 42,
      rotation: 0.18
    };
  }
  if (resourceNodeId === "resource-node.iron-surface") {
    return {
      visualKind: "strata-slab",
      points: [
        [-1, -0.5],
        [-0.52, -0.88],
        [0.1, -0.68],
        [0.74, -0.92],
        [1, -0.24],
        [0.72, 0.58],
        [0.14, 0.82],
        [-0.48, 0.68],
        [-0.92, 0.18]
      ],
      radiusX: 57,
      radiusY: 40,
      rotation: -0.08
    };
  }
  throw new Error(`Unknown resource node ${resourceNodeId}`);
}
