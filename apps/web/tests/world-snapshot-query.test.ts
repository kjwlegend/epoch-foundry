import {
  SIMULATION_CONTENT
} from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  RESOURCE_GROUND_HALO_CELLS
} from "../src/presentation/renderer/resource-ground-model";
import {
  resourceNodesInVisibleCells,
  worldSnapshotQueryBounds
} from "../src/presentation/renderer/world-snapshot-query";

describe("world snapshot presentation query", () => {
  it("queries a four-cell resource halo across adjacent camera windows", () => {
    const leftVisible = {
      minX: 0,
      maxX: 4,
      minY: -1,
      maxY: 1
    };
    const rightVisible = {
      minX: 5,
      maxX: 9,
      minY: -1,
      maxY: 1
    };

    const leftQuery = worldSnapshotQueryBounds(leftVisible);
    const rightQuery = worldSnapshotQueryBounds(rightVisible);

    expect(leftQuery).toEqual({
      minX: leftVisible.minX - RESOURCE_GROUND_HALO_CELLS,
      maxX: leftVisible.maxX + RESOURCE_GROUND_HALO_CELLS,
      minY: leftVisible.minY - RESOURCE_GROUND_HALO_CELLS,
      maxY: leftVisible.maxY + RESOURCE_GROUND_HALO_CELLS
    });
    expect(rightQuery.minX).toBeLessThanOrEqual(leftVisible.maxX);
    expect(leftQuery.maxX).toBeGreaterThanOrEqual(rightVisible.minX);

    const simulation = new Simulation(
      undefined,
      SIMULATION_CONTENT
    );
    const leftSnapshot = simulation.worldSnapshot(leftQuery);
    const rightSnapshot = simulation.worldSnapshot(rightQuery);
    const adjacentIds = resourceIds(
      rightSnapshot.resourceNodes.filter(({ position }) =>
        position.x > leftVisible.maxX &&
        position.x <= rightVisible.maxX &&
        position.y >= rightVisible.minY &&
        position.y <= rightVisible.maxY
      )
    );

    expect(adjacentIds.length).toBeGreaterThan(0);

    expect(resourceIds(leftSnapshot.resourceNodes)).toEqual(
      expect.arrayContaining(adjacentIds)
    );
    expect(resourceIds(rightSnapshot.resourceNodes)).toEqual(
      expect.arrayContaining(adjacentIds)
    );
    expect(
      resourceIds(
        resourceNodesInVisibleCells(
          leftSnapshot.resourceNodes,
          leftVisible
        )
      )
    ).not.toEqual(expect.arrayContaining(adjacentIds));
    expect(
      resourceIds(
        resourceNodesInVisibleCells(
          rightSnapshot.resourceNodes,
          rightVisible
        )
      )
    ).toEqual(expect.arrayContaining(adjacentIds));
  });
});

function resourceIds(
  resources: readonly {
    readonly position: { readonly x: number; readonly y: number };
  }[]
): string[] {
  return resources.map(
    ({ position }) => `${position.x},${position.y}`
  );
}
