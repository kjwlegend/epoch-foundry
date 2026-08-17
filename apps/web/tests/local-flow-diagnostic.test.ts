import { describe, expect, it } from "vitest";
import {
  localFlowPositions,
  projectLocalFlowDiagnostic
} from "../src/application/inspection/local-flow-diagnostic";
import {
  acceptingEdge,
  building,
  buildingTarget,
  disconnectedEdge,
  flowSource,
  rejectedEdge,
  unknownEdge
} from "./local-flow-test-fixtures";

describe("local flow diagnostic projection", () => {
  it.each([
    [0, { x: 4, y: 3 }],
    [1, { x: 5, y: 4 }],
    [2, { x: 4, y: 5 }],
    [3, { x: 3, y: 4 }]
  ] as const)(
    "projects direction %i through the authoritative unknown edge",
    (direction, target) => {
      const source = building(
        { x: 4, y: 4 },
        direction
      );
      const simulation = flowSource(
        [source],
        [
          unknownEdge(
            source.position,
            { kind: "empty", position: target }
          )
        ]
      );

      const projected = projectLocalFlowDiagnostic(
        simulation,
        source.position
      );

      expect(projected?.slots[1]).toEqual({
        position: target,
        entity: { kind: "empty" }
      });
      expect(projected?.connections[0]).toEqual({
        status: "unknown",
        itemId: null,
        reason: "no-current-output-item"
      });
      expect(projected?.firstFailure).toBeNull();
      expect(simulation.inspectOutputEdge).toHaveBeenCalledWith(
        source.position
      );
    }
  );

  it("projects building and hub facts without disguising the terminal", () => {
    const source = building({ x: -2, y: 0 }, 1, {
      itemId: "item.iron-ore"
    });
    const receiver = building({ x: -1, y: 0 }, 1, {
      itemId: "item.copper-ore",
      state: "moving"
    });
    const simulation = flowSource(
      [source, receiver],
      [
        acceptingEdge(
          source.position,
          buildingTarget(receiver),
          "item.iron-ore"
        ),
        acceptingEdge(
          receiver.position,
          { kind: "hub", position: { x: 0, y: 0 } },
          "item.copper-ore"
        )
      ]
    );

    const projected = projectLocalFlowDiagnostic(
      simulation,
      source.position
    );

    expect(
      projected?.slots.map((slot) => slot.entity.kind)
    ).toEqual(["building", "building", "hub"]);
    expect(projected?.slots[1].entity).toMatchObject({
      kind: "building",
      buildingId: "building.belt",
      runtimeKind: "belt",
      operatingState: "moving",
      itemId: "item.copper-ore",
      direction: 1
    });
    expect(
      projected?.connections.map(
        (connection) => connection.status
      )
    ).toEqual(["accepting", "accepting"]);

    const directHub = flowSource(
      [receiver],
      [
        acceptingEdge(
          receiver.position,
          { kind: "hub", position: { x: 0, y: 0 } },
          "item.copper-ore"
        )
      ]
    );
    const terminal = projectLocalFlowDiagnostic(
      directHub,
      receiver.position
    );
    expect(
      terminal?.slots.map((slot) => slot.entity.kind)
    ).toEqual(["building", "hub", "terminal"]);
    expect(terminal?.slots[2].position).toBeNull();
    expect(terminal?.connections[1].status).toBe("terminal");
  });

  it("keeps empty and inconsistent targets explicit", () => {
    const source = building({ x: 2, y: 2 }, 1, {
      itemId: "item.iron-ore"
    });
    const target = { x: 3, y: 2 };
    const disconnected = flowSource(
      [source],
      [
        disconnectedEdge(
          source.position,
          { kind: "empty", position: target },
          "item.iron-ore"
        )
      ]
    );

    const empty = projectLocalFlowDiagnostic(
      disconnected,
      source.position
    );
    expect(
      empty?.slots.map((slot) => slot.entity.kind)
    ).toEqual(["building", "empty", "unknown"]);
    expect(empty?.firstFailure).toMatchObject({
      slotIndex: 1,
      reason: "no-receiver",
      position: target
    });

    const inconsistent = flowSource(
      [source],
      [
        unknownEdge(source.position, {
          kind: "building",
          position: target,
          buildingId: "building.belt",
          runtimeKind: "belt"
        })
      ]
    );
    expect(
      projectLocalFlowDiagnostic(
        inconsistent,
        source.position
      )?.slots.map((slot) => slot.entity.kind)
    ).toEqual(["building", "unknown", "unknown"]);
  });

  it("never promotes unknown evidence to accepting", () => {
    const source = building({ x: 1, y: 1 }, 1);
    const receiver = building({ x: 2, y: 1 }, 1);
    const simulation = flowSource(
      [source, receiver],
      [
        unknownEdge(
          source.position,
          buildingTarget(receiver)
        ),
        unknownEdge(receiver.position, {
          kind: "empty",
          position: { x: 3, y: 1 }
        })
      ]
    );
    const projected = projectLocalFlowDiagnostic(
      simulation,
      source.position
    );

    expect(
      projected?.connections.every(
        (connection) => connection.status === "unknown"
      )
    ).toBe(true);
    expect(projected?.firstFailure).toBeNull();
  });

  it("is stable, owns positions, and does not mutate its source", () => {
    const source = building({ x: 1, y: 1 }, 1, {
      itemId: "item.iron-ore"
    });
    const receiver = building({ x: 2, y: 1 }, 1);
    const edge = rejectedEdge(
      source.position,
      buildingTarget(receiver),
      "item.iron-ore",
      "target-full"
    );
    const simulation = flowSource(
      [source, receiver],
      [
        edge,
        unknownEdge(receiver.position, {
          kind: "empty",
          position: { x: 3, y: 1 }
        })
      ]
    );
    const before = JSON.stringify({ source, receiver, edge });

    const first = projectLocalFlowDiagnostic(
      simulation,
      source.position
    );
    const second = projectLocalFlowDiagnostic(
      simulation,
      source.position
    );

    expect(second).toEqual(first);
    expect(JSON.stringify({ source, receiver, edge })).toBe(
      before
    );
    expect(first?.slots[0].position).not.toBe(source.position);
    expect(first?.firstFailure).toMatchObject({
      slotIndex: 1,
      reason: "target-full",
      position: receiver.position
    });
    expect(localFlowPositions(first)).toEqual([
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 }
    ]);
  });

  it("returns null unless the selected cell is a building", () => {
    const simulation = flowSource([], []);

    expect(
      projectLocalFlowDiagnostic(simulation, { x: 0, y: 0 })
    ).toBeNull();
    expect(
      projectLocalFlowDiagnostic(simulation, null)
    ).toBeNull();
    expect(simulation.inspectOutputEdge).not.toHaveBeenCalled();
  });
});
