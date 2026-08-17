import type { ResourceNodeSnapshot } from "@fluxloom/sim";

/**
 * Normalizes authoritative resource nodes before any raster projection.
 * This keeps icon and ground composition invariant when an adapter reorders
 * nodes or repeats a halo entry at a query boundary.
 */
export function canonicalResourceNodesForPresentation(
  nodes: readonly ResourceNodeSnapshot[]
): ResourceNodeSnapshot[] {
  const byAuthorityKey = new Map<string, ResourceNodeSnapshot>();
  for (const node of nodes) {
    const key = `${node.position.x},${node.position.y}:${node.resourceNodeId}`;
    if (!byAuthorityKey.has(key)) byAuthorityKey.set(key, node);
  }
  return [...byAuthorityKey.values()].sort((left, right) =>
    compareInteger(left.position.y, right.position.y) ||
    compareInteger(left.position.x, right.position.x) ||
    left.resourceNodeId.localeCompare(right.resourceNodeId)
  );
}

function compareInteger(left: number, right: number): number {
  return left < right ? -1 : left > right ? 1 : 0;
}
