import type { ResourceNodeId } from "@fluxloom/sim";
import type {
  ResourceObjectIdentity,
  ResourceWorldVisualKind
} from "./resource-node-world-model";

export interface ResourceWorldProfile {
  readonly visualKind: ResourceWorldVisualKind;
  readonly bedPoints: readonly (readonly [number, number])[];
  readonly bedRadiusX: number;
  readonly bedRadiusY: number;
  readonly shadowRadiusX: number;
  readonly shadowRadiusY: number;
  readonly objectIdentity: ResourceObjectIdentity;
  readonly silhouetteProfile: readonly number[];
}

export function resourceWorldProfile(
  resourceNodeId: ResourceNodeId
): ResourceWorldProfile {
  if (resourceNodeId === "resource-node.forest") {
    return {
      visualKind: "timber-stand",
      bedPoints: [
        [-1, 0.12],
        [-0.72, -0.66],
        [-0.12, -0.92],
        [0.52, -0.7],
        [1, -0.08],
        [0.72, 0.62],
        [0.08, 0.9],
        [-0.66, 0.7]
      ],
      bedRadiusX: 25,
      bedRadiusY: 18,
      shadowRadiusX: 22,
      shadowRadiusY: 8,
      objectIdentity: {
        nominalWidth: 58,
        nominalHeight: 48,
        silhouetteMass: "staggered-columns",
        surfaceStructure: "growth-rings",
        contactShadowRadiusX: 25,
        contactShadowRadiusY: 6
      },
      silhouetteProfile: [1, 4, 9, 12, 6, 10, 11, 5, 8, 6, 3, 1]
    };
  }
  if (resourceNodeId === "resource-node.iron-surface") {
    return {
      visualKind: "iron-outcrop",
      bedPoints: [
        [-1, -0.32],
        [-0.48, -0.86],
        [0.18, -0.72],
        [0.76, -0.94],
        [1, -0.18],
        [0.68, 0.72],
        [-0.12, 0.9],
        [-0.82, 0.52]
      ],
      bedRadiusX: 26,
      bedRadiusY: 17,
      shadowRadiusX: 23,
      shadowRadiusY: 8,
      objectIdentity: {
        nominalWidth: 66,
        nominalHeight: 40,
        silhouetteMass: "horizontal-slab",
        surfaceStructure: "laminated-facets",
        contactShadowRadiusX: 29,
        contactShadowRadiusY: 6
      },
      silhouetteProfile: [2, 5, 7, 8, 8, 9, 9, 8, 8, 7, 5, 2]
    };
  }
  if (resourceNodeId === "resource-node.copper-vein") {
    return {
      visualKind: "copper-fork",
      bedPoints: [
        [-1, 0.3],
        [-0.58, -0.42],
        [-0.16, -0.12],
        [0.24, -0.9],
        [0.62, -0.42],
        [1, -0.64],
        [0.78, 0.26],
        [0.12, 0.76],
        [-0.58, 0.84]
      ],
      bedRadiusX: 27,
      bedRadiusY: 17,
      shadowRadiusX: 20,
      shadowRadiusY: 7,
      objectIdentity: {
        nominalWidth: 58,
        nominalHeight: 58,
        silhouetteMass: "branching-y",
        surfaceStructure: "raised-vein",
        contactShadowRadiusX: 21,
        contactShadowRadiusY: 5
      },
      silhouetteProfile: [1, 2, 6, 11, 4, 12, 3, 10, 5, 8, 2, 1]
    };
  }
  if (resourceNodeId === "resource-node.coal-layer") {
    return {
      visualKind: "coal-cluster",
      bedPoints: [
        [-1, -0.2],
        [-0.72, -0.72],
        [-0.2, -0.82],
        [0.18, -0.58],
        [0.62, -0.78],
        [1, -0.16],
        [0.78, 0.64],
        [0.08, 0.86],
        [-0.62, 0.66]
      ],
      bedRadiusX: 26,
      bedRadiusY: 18,
      shadowRadiusX: 23,
      shadowRadiusY: 8,
      objectIdentity: {
        nominalWidth: 64,
        nominalHeight: 43,
        silhouetteMass: "porous-mound",
        surfaceStructure: "pores-and-cracks",
        contactShadowRadiusX: 28,
        contactShadowRadiusY: 7
      },
      silhouetteProfile: [2, 5, 8, 9, 8, 10, 9, 10, 8, 7, 4, 2]
    };
  }
  if (resourceNodeId === "resource-node.gold-surface") {
    return {
      visualKind: "gold-crown",
      bedPoints: [
        [-0.94, 0.1],
        [-0.58, -0.72],
        [-0.08, -0.52],
        [0.3, -0.94],
        [0.78, -0.54],
        [1, 0.18],
        [0.5, 0.82],
        [-0.18, 0.72],
        [-0.7, 0.9]
      ],
      bedRadiusX: 24,
      bedRadiusY: 17,
      shadowRadiusX: 19,
      shadowRadiusY: 7,
      objectIdentity: {
        nominalWidth: 58,
        nominalHeight: 60,
        silhouetteMass: "crystal-crown",
        surfaceStructure: "notched-crystal",
        contactShadowRadiusX: 24,
        contactShadowRadiusY: 5
      },
      silhouetteProfile: [1, 4, 10, 5, 12, 6, 11, 5, 9, 4, 2, 0]
    };
  }
  throw new Error(`Unknown resource node ${resourceNodeId}`);
}
