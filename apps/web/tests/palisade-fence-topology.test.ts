import { describe, expect, it } from "vitest";
import {
  PALISADE_FENCE_CONNECTION,
  projectPalisadeFenceTopology
} from "../src/presentation/renderer/palisade-fence-topology";

describe("palisade fence topology", () => {
  it("keeps isolated fences independent and joins orthogonal neighbours", () => {
    const topology = projectPalisadeFenceTopology([
      fence(0, 0),
      fence(1, 0),
      fence(1, 1),
      fence(4, 4),
      other(0, 1)
    ]);

    expect(topology.get("0:0")?.connectionMask).toBe(
      PALISADE_FENCE_CONNECTION.east
    );
    expect(topology.get("1:0")?.connectionMask).toBe(
      PALISADE_FENCE_CONNECTION.west |
        PALISADE_FENCE_CONNECTION.south
    );
    expect(topology.get("1:1")?.connectionMask).toBe(
      PALISADE_FENCE_CONNECTION.north
    );
    expect(topology.get("4:4")?.connectionMask).toBe(0);
  });

  it("recomputes both ends when a middle fence is removed", () => {
    const connected = projectPalisadeFenceTopology([
      fence(-1, 0),
      fence(0, 0),
      fence(1, 0)
    ]);
    const removed = projectPalisadeFenceTopology([
      fence(-1, 0),
      fence(1, 0)
    ]);

    expect(connected.get("0:0")?.connectionMask).toBe(
      PALISADE_FENCE_CONNECTION.east |
        PALISADE_FENCE_CONNECTION.west
    );
    expect(removed.get("-1:0")?.connectionMask).toBe(0);
    expect(removed.get("1:0")?.connectionMask).toBe(0);
  });

  it("projects corners, T junctions and crosses from the same four-neighbour rule", () => {
    const topology = projectPalisadeFenceTopology([
      fence(0, -1),
      fence(-1, 0),
      fence(0, 0),
      fence(1, 0),
      fence(0, 1)
    ]);

    expect(topology.get("0:0")?.connectionMask).toBe(15);
    expect(topology.get("0:-1")?.connectionMask).toBe(
      PALISADE_FENCE_CONNECTION.south
    );
    expect(topology.get("-1:0")?.connectionMask).toBe(
      PALISADE_FENCE_CONNECTION.east
    );
  });
});

function fence(x: number, y: number) {
  return {
    buildingId: "building.fireseed.palisade-fence" as const,
    position: { x, y }
  };
}

function other(x: number, y: number) {
  return {
    buildingId: "building.belt" as const,
    position: { x, y }
  };
}
