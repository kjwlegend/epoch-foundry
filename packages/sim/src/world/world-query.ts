import type {
  BuildingDefinitionId,
  GridBounds,
  GridPosition,
  ResourceExtractionProfile,
  ResourceNodeId,
  ResourceNodeSnapshot,
  SimResourceNodeDefinition,
  SimulationContent
} from "../domain/simulation-model";
import { coordinateHash } from "./coordinate-hash";
import { farFieldResourceAt } from "./far-field-resource-query";

export const HUB_POSITION: GridPosition = Object.freeze({ x: 0, y: 0 });

export function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

export function samePosition(a: GridPosition, b: GridPosition): boolean {
  return a.x === b.x && a.y === b.y;
}

export function comparePositions(a: GridPosition, b: GridPosition): number {
  return a.y - b.y || a.x - b.x;
}

export function resourceAt(
  position: GridPosition,
  seed: number,
  content: SimulationContent
): ResourceNodeId | null {
  const worldBounds = content.resourceDistribution.worldBounds;
  if (
    worldBounds &&
    (position.x < worldBounds.minX || position.x > worldBounds.maxX ||
      position.y < worldBounds.minY || position.y > worldBounds.maxY)
  ) {
    return null;
  }
  const fixed = content.resourceDistribution.fixedPlacements.find(
    (placement) => samePosition(placement.position, position)
  );
  if (fixed) return fixed.resourceNodeId;

  if (
    content.resourceDistribution.version >= 3 &&
    content.resourceDistribution.fixedPlacements.some(
      (placement) =>
        Math.max(
          Math.abs(placement.position.x - position.x),
          Math.abs(placement.position.y - position.y)
        ) <= 1
    )
  ) {
    return null;
  }

  const exclusionRadius =
    content.resourceDistribution.exclusionRadius;
  if (
    Math.abs(position.x) <= exclusionRadius &&
    Math.abs(position.y) <= exclusionRadius
  ) {
    return null;
  }

  const radius = Math.max(
    Math.abs(position.x),
    Math.abs(position.y)
  );
  const band = content.resourceDistribution.radialBands?.find(
    (candidate) =>
      radius >= candidate.minRadius &&
      radius <= candidate.maxRadius
  );
  const generated =
    band?.resourceNodeIds ??
    content.resourceDistribution.generatedResourceNodeIds;
  const farField = content.resourceDistribution.farField;
  const isFullyFarField =
    content.resourceDistribution.version >= 4 &&
    farField !== undefined &&
    radius >= farField.startRadius + farField.blendWidth;
  const mayUseLegacyGeneration =
    band !== undefined || !isFullyFarField;
  if (generated.length > 0 && mayUseLegacyGeneration) {
    const clusterSize = content.resourceDistribution.generatedClusterSize ?? 1;
    const clusterX = Math.floor(position.x / clusterSize);
    const clusterY = Math.floor(position.y / clusterSize);
    const hash = coordinateHash(clusterX, clusterY, seed);
    if (
      hash %
        (band?.densityModulo ??
          content.resourceDistribution.densityModulo) ===
      0
    ) {
      const selectionHash = coordinateHash(
        clusterX + 0x51ed,
        clusterY - 0x2d17,
        seed ^ 0x6d2b79f5
      );
      return generated[selectionHash % generated.length] ?? null;
    }
  }

  if (
    content.resourceDistribution.version < 4 ||
    !farField ||
    radius < farField.startRadius
  ) {
    return null;
  }
  const farFieldResource = farFieldResourceAt(
    position,
    seed,
    farField
  );
  if (!farFieldResource) return null;
  const blendedDistance = radius - farField.startRadius + 1;
  if (blendedDistance < farField.blendWidth) {
    const blendHash = coordinateHash(
      position.x - 0x492b,
      position.y + 0x1f3d,
      seed ^ Math.imul(farField.generationVersion, 0x85ebca6b)
    );
    if (blendHash % farField.blendWidth >= blendedDistance) {
      return null;
    }
  }
  return farFieldResource;
}

export function resourceNodesInBounds(
  bounds: GridBounds,
  seed: number,
  content: SimulationContent
): ResourceNodeSnapshot[] {
  const nodes: ResourceNodeSnapshot[] = [];
  for (let y = bounds.minY; y <= bounds.maxY; y += 1) {
    for (let x = bounds.minX; x <= bounds.maxX; x += 1) {
      const resourceNodeId = resourceAt({ x, y }, seed, content);
      if (!resourceNodeId) continue;
      nodes.push({
        position: { x, y },
        resourceNodeId
      });
    }
  }
  return nodes;
}

export function requiredResourceNodeDefinition(
  content: Pick<SimulationContent, "resourceNodes">,
  resourceNodeId: ResourceNodeId,
  path: string
): SimResourceNodeDefinition {
  const definition = content.resourceNodes.find(
    (candidate) => candidate.id === resourceNodeId
  );
  if (!definition) {
    throw new Error(
      `${path} references unknown resource node ${resourceNodeId}`
    );
  }
  return definition;
}

export function requiredExtractionProfile(
  definition: SimResourceNodeDefinition,
  buildingId: BuildingDefinitionId,
  path: string
): ResourceExtractionProfile {
  const profile = definition.extractionProfiles.find(
    (candidate) => candidate.buildingId === buildingId
  );
  if (!profile) {
    throw new Error(
      `${path} has no extraction profile for ${buildingId}`
    );
  }
  return profile;
}
