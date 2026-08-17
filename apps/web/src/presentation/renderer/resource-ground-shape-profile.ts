import type { ResourceGroundVisualKind } from "./resource-ground-profile";

export type ResourceGroundPolygonBand = "basin" | "outer" | "inner";

/**
 * Keeps exact copper veins narrow while widening their quiet clay territory.
 * Without this cross-axis expansion, nearby diagonal vein patches merge into
 * a constant-width orange stripe that reads as a road rather than geology.
 */
export function resourceGroundAcrossScale(
  visualKind: ResourceGroundVisualKind,
  band: ResourceGroundPolygonBand
): number {
  if (visualKind === "forked-vein") {
    if (band === "basin") return 1.55;
    if (band === "outer") return 1.4;
    return 1.05;
  }
  if (visualKind === "compressed-band") {
    if (band === "basin") return 1.45;
    if (band === "outer") return 1.32;
  }
  return 1;
}

/**
 * Copper territory is a clay basin with a narrow vein inside it. Shortening
 * only the wide bands prevents neighbouring deposits from forming one long,
 * constant-width strip while preserving the readable inner fork.
 */
export function resourceGroundAlongScale(
  visualKind: ResourceGroundVisualKind,
  band: ResourceGroundPolygonBand
): number {
  if (visualKind === "forked-vein") {
    if (band === "basin") return 0.78;
    if (band === "outer") return 0.88;
  }
  if (visualKind === "compressed-band") {
    if (band === "basin") return 0.82;
    if (band === "outer") return 0.9;
  }
  return 1;
}

/**
 * The quiet clay envelope may turn independently of the copper seam. This is
 * seeded in the projection model; the values here are maximum radians.
 */
export function resourceGroundRotationSpread(
  visualKind: ResourceGroundVisualKind,
  band: ResourceGroundPolygonBand
): number {
  if (visualKind === "forked-vein") {
    if (band === "basin") return 0.72;
    if (band === "outer") return 0.48;
  }
  if (visualKind === "compressed-band") {
    if (band === "basin") return 0.52;
    if (band === "outer") return 0.34;
  }
  return 0;
}
