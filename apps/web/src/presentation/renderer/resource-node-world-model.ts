import type {
  ResourceNodeId,
  ResourceNodeSnapshot
} from "@fluxloom/sim";
import { CELL_SIZE } from "../camera/world-camera";
import {
  canonicalResourceNodesForPresentation
} from "./resource-node-presentation-order";
import {
  projectResourceBedContact,
  type ResourceBedContactModel
} from "./resource-bed-contact-model";
import {
  resourceWorldProfile,
  type ResourceWorldProfile
} from "./resource-node-world-profile";

export type ResourceWorldVisualKind =
  | "timber-stand"
  | "iron-outcrop"
  | "copper-fork"
  | "coal-cluster"
  | "gold-crown";

export type ResourceSilhouetteMass =
  | "staggered-columns"
  | "horizontal-slab"
  | "branching-y"
  | "porous-mound"
  | "crystal-crown";

export type ResourceSurfaceStructure =
  | "growth-rings"
  | "laminated-facets"
  | "raised-vein"
  | "pores-and-cracks"
  | "notched-crystal";

export interface ResourceObjectIdentity {
  readonly nominalWidth: number;
  readonly nominalHeight: number;
  readonly silhouetteMass: ResourceSilhouetteMass;
  readonly surfaceStructure: ResourceSurfaceStructure;
  readonly contactShadowRadiusX: number;
  readonly contactShadowRadiusY: number;
}

export const RESOURCE_NODE_WORLD_PRESENTATION_VERSION = 2;

export interface ResourceNodeWorldModel {
  readonly resourceNodeId: ResourceNodeId;
  readonly visualKind: ResourceWorldVisualKind;
  readonly x: number;
  readonly y: number;
  readonly variant: 0 | 1 | 2 | 3;
  readonly mirror: -1 | 1;
  readonly contactShadow: {
    readonly offsetX: 4;
    readonly offsetY: 6;
    readonly radiusX: number;
    readonly radiusY: number;
  };
  readonly bedPolygon: readonly number[];
  readonly groundContact: ResourceBedContactModel;
  readonly objectIdentity: ResourceObjectIdentity;
  /**
   * A normalized grayscale silhouette sample used by visual regression tests.
   * It is descriptive presentation data, never resource or placement authority.
   */
  readonly silhouetteProfile: readonly number[];
}

export function projectResourceNodeWorldModels(
  nodes: readonly ResourceNodeSnapshot[]
): readonly ResourceNodeWorldModel[] {
  return canonicalResourceNodesForPresentation(nodes).map((node) => {
    const profile = resourceWorldProfile(node.resourceNodeId);
    const value = resourceVisualHash(
      node.position.x,
      node.position.y,
      resourceSalt(node.resourceNodeId) ^
        RESOURCE_NODE_WORLD_PRESENTATION_VERSION
    );
    const variant = (value & 3) as 0 | 1 | 2 | 3;
    const mirror = (value & 4) === 0 ? -1 : 1;
    const x = node.position.x * CELL_SIZE;
    const y = node.position.y * CELL_SIZE;
    const rotation = signedUnit(value >>> 8) * 0.055;

    const bedPolygon = projectBedPolygon(
      profile,
      x,
      y,
      rotation,
      value
    );
    return {
      resourceNodeId: node.resourceNodeId,
      visualKind: profile.visualKind,
      x,
      y,
      variant,
      mirror,
      contactShadow: {
        offsetX: 4,
        offsetY: 6,
        radiusX: profile.shadowRadiusX,
        radiusY: profile.shadowRadiusY
      },
      bedPolygon,
      groundContact: projectResourceBedContact(
        bedPolygon,
        x,
        y,
        profile.visualKind,
        value
      ),
      objectIdentity: profile.objectIdentity,
      silhouetteProfile: profile.silhouetteProfile
    };
  });
}

export function resourceWorldVisualKind(
  resourceNodeId: ResourceNodeId
): ResourceWorldVisualKind {
  return resourceWorldProfile(resourceNodeId).visualKind;
}

function projectBedPolygon(
  profile: ResourceWorldProfile,
  x: number,
  y: number,
  rotation: number,
  seed: number
): number[] {
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  return profile.bedPoints.flatMap(([pointX, pointY], index) => {
    const jitterValue = mix32(seed ^ Math.imul(index + 1, 0x45d9f3b));
    const jitter = 0.96 + (jitterValue % 9) / 100;
    const localX = pointX * profile.bedRadiusX * jitter;
    const localY = pointY * profile.bedRadiusY * jitter;
    return [
      x + localX * cosine - localY * sine,
      y + localX * sine + localY * cosine
    ];
  });
}

function signedUnit(value: number): number {
  return ((value & 0xffff) / 0x7fff) - 1;
}

function resourceSalt(resourceNodeId: ResourceNodeId): number {
  let value = 0x811c9dc5;
  for (const character of resourceNodeId) {
    value ^= character.charCodeAt(0);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

function resourceVisualHash(
  x: number,
  y: number,
  seed: number
): number {
  return mix32(
    Math.imul(x, 374_761_393) ^
      Math.imul(y, 668_265_263) ^
      seed
  );
}

function mix32(input: number): number {
  let value = input | 0;
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b);
  return (value ^ (value >>> 16)) >>> 0;
}
