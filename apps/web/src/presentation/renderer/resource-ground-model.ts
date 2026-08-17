import type {
  ResourceNodeId,
  ResourceNodeSnapshot
} from "@fluxloom/sim";
import { CELL_SIZE } from "../camera/world-camera";
import {
  canonicalResourceNodesForPresentation
} from "./resource-node-presentation-order";
import {
  resourceCoordinateHash,
  resourceGroundProjectionSeed,
  resourceIdSalt,
  signedHashUnit
} from "./resource-ground-hash";
import {
  resourceGroundProfile,
  type ResourceGroundProfile,
  type ResourceGroundVisualKind
} from "./resource-ground-profile";
import {
  resourceGroundAcrossScale,
  resourceGroundAlongScale,
  resourceGroundRotationSpread,
  type ResourceGroundPolygonBand
} from "./resource-ground-shape-profile";

export type { ResourceGroundVisualKind } from "./resource-ground-profile";

/**
 * Bump only when an intentional visual migration is accepted. Keeping the
 * version in the projection input prevents an art change from silently
 * changing an established seeded world.
 */
export const RESOURCE_GROUND_PRESENTATION_VERSION = 4;

/**
 * Resource patches can extend beyond the queried cell and nearby real nodes
 * can share a geological band. Callers querying the authoritative Sim world
 * need this many cells of halo around the actually visible bounds.
 */
export const RESOURCE_GROUND_HALO_CELLS = 4;

export interface ResourceGroundProjectionContext {
  readonly worldSeed: number;
  readonly presentationVersion: number;
}

export interface ResourceGroundPatchModel {
  readonly resourceNodeId: ResourceNodeId;
  readonly visualKind: ResourceGroundVisualKind;
  readonly x: number;
  readonly y: number;
  readonly basinPolygon: number[];
  readonly outerPolygon: number[];
  readonly innerPolygon: number[];
}

export interface ResourceGroundFieldModel {
  readonly patches: readonly ResourceGroundPatchModel[];
}

export function projectResourceGroundField(
  nodes: readonly ResourceNodeSnapshot[],
  context: ResourceGroundProjectionContext
): ResourceGroundFieldModel {
  const canonicalNodes = canonicalResourceNodesForPresentation(nodes);
  const projectionSeed = resourceGroundProjectionSeed(
    context.worldSeed,
    context.presentationVersion
  );
  const patches = canonicalNodes.map((node) =>
    projectPatch(node, projectionSeed)
  );
  return { patches };
}

function projectPatch(
  node: ResourceNodeSnapshot,
  projectionSeed: number
): ResourceGroundPatchModel {
  const x = node.position.x * CELL_SIZE;
  const y = node.position.y * CELL_SIZE;
  const profile = resourceGroundProfile(node.resourceNodeId);
  const resourceSalt = resourceIdSalt(node.resourceNodeId);
  const value = resourceCoordinateHash(
    node.position.x,
    node.position.y,
    projectionSeed ^ resourceSalt
  );
  const rotation =
    profile.rotation + signedHashUnit(value >>> 7) * 0.09;
  const basinOffset = projectBandOffset(
    node.position.x,
    node.position.y,
    projectionSeed ^ resourceSalt,
    "basin"
  );
  const outerOffset = projectBandOffset(
    node.position.x,
    node.position.y,
    projectionSeed ^ resourceSalt,
    "outer"
  );
  return {
    resourceNodeId: node.resourceNodeId,
    visualKind: profile.visualKind,
    x,
    y,
    basinPolygon: transformPolygon(
      profile,
      x + basinOffset.x,
      y + basinOffset.y,
      node.position.x,
      node.position.y,
      rotationForBand(
        rotation,
        profile.visualKind,
        "basin",
        node.position.x,
        node.position.y,
        projectionSeed
      ),
      1.58 * resourceGroundAlongScale(profile.visualKind, "basin"),
      resourceGroundAcrossScale(profile.visualKind, "basin"),
      projectionSeed ^ resourceSalt,
      0x5b1746c9
    ),
    outerPolygon: transformPolygon(
      profile,
      x + outerOffset.x,
      y + outerOffset.y,
      node.position.x,
      node.position.y,
      rotationForBand(
        rotation,
        profile.visualKind,
        "outer",
        node.position.x,
        node.position.y,
        projectionSeed
      ),
      1.08 * resourceGroundAlongScale(profile.visualKind, "outer"),
      resourceGroundAcrossScale(profile.visualKind, "outer"),
      projectionSeed ^ resourceSalt,
      0x16a2b3c7
    ),
    innerPolygon: transformPolygon(
      profile,
      x,
      y,
      node.position.x,
      node.position.y,
      rotation,
      0.68 * resourceGroundAlongScale(profile.visualKind, "inner"),
      resourceGroundAcrossScale(profile.visualKind, "inner"),
      projectionSeed ^ resourceSalt,
      0x37b1d2a5
    )
  };
}

function projectBandOffset(
  worldCellX: number,
  worldCellY: number,
  projectionSeed: number,
  band: Extract<ResourceGroundPolygonBand, "basin" | "outer">
): { readonly x: number; readonly y: number } {
  const value = resourceCoordinateHash(
    worldCellX,
    worldCellY,
    projectionSeed ^ (band === "basin" ? 0x31b46d2f : 0x6a3c8e19)
  );
  const radius = band === "basin" ? 8 : 4;
  const angle = ((value >>> 8) % 64) * Math.PI / 32;
  const distance = radius * (0.55 + ((value >>> 17) % 46) / 100);
  return {
    x: Math.cos(angle) * distance,
    y: Math.sin(angle) * distance
  };
}

function rotationForBand(
  rotation: number,
  visualKind: ResourceGroundVisualKind,
  band: ResourceGroundPolygonBand,
  worldCellX: number,
  worldCellY: number,
  projectionSeed: number
): number {
  const spread = resourceGroundRotationSpread(visualKind, band);
  if (spread === 0) return rotation;
  const bandSalt = band === "basin" ? 0x2f6e2b1d : 0x72c495a3;
  const value = resourceCoordinateHash(
    worldCellX,
    worldCellY,
    projectionSeed ^ bandSalt
  );
  return rotation + signedHashUnit(value) * spread;
}

function transformPolygon(
  profile: ResourceGroundProfile,
  x: number,
  y: number,
  worldCellX: number,
  worldCellY: number,
  rotation: number,
  scale: number,
  acrossScale: number,
  projectionSeed: number,
  shapeSalt: number
): number[] {
  const cosine = Math.cos(rotation);
  const sine = Math.sin(rotation);
  return profile.points.flatMap(([pointX, pointY], index) => {
    const value = resourceCoordinateHash(
      worldCellX + index * 17,
      worldCellY - index * 29,
      projectionSeed ^ shapeSalt
    );
    const jitter = 0.94 + (value % 13) / 100;
    const localX = pointX * profile.radiusX * scale * jitter;
    const localY =
      pointY * profile.radiusY * scale * acrossScale * jitter;
    return [
      x + localX * cosine - localY * sine,
      y + localX * sine + localY * cosine
    ];
  });
}
