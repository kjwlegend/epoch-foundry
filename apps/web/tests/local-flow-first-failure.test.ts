import { describe, expect, it } from "vitest";
import {
  projectLocalFlowDiagnostic
} from "../src/application/inspection/local-flow-diagnostic";
import {
  acceptingEdge,
  building,
  buildingTarget,
  disconnectedEdge,
  flowSource,
  rejectedEdge,
  rejection,
  unknownEdge
} from "./local-flow-test-fixtures";

describe("local flow first failure selection", () => {
  it("uses spatial order before reason priority", () => {
    const source = building({ x: 1, y: 1 }, 1, {
      state: "invalid-input",
      reason: "unsupported-item",
      lastRejection: rejection(
        "unsupported-item",
        { x: 0, y: 1 }
      )
    });
    const receiver = building({ x: 2, y: 1 }, 1, {
      itemId: "item.iron-ore"
    });
    const next = building({ x: 3, y: 1 }, 1);
    const simulation = flowSource(
      [source, receiver, next],
      [
        disconnectedEdge(
          source.position,
          buildingTarget(receiver),
          "item.iron-ore"
        ),
        rejectedEdge(
          receiver.position,
          buildingTarget(next),
          "item.iron-ore",
          "wrong-input-side"
        )
      ]
    );

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        source.position
      )?.firstFailure
    ).toEqual({
      slotIndex: 0,
      reason: "unsupported-item",
      position: source.position,
      relatedPosition: { x: 0, y: 1 }
    });
  });

  it("uses priority only between authoritative reasons at B", () => {
    const source = building({ x: 1, y: 1 }, 1, {
      state: "blocked-output"
    });
    const receiver = building({ x: 2, y: 1 }, 1, {
      state: "invalid-input",
      reason: "wrong-input-side",
      lastRejection: rejection(
        "wrong-input-side",
        source.position
      )
    });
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

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        source.position
      )?.firstFailure
    ).toEqual({
      slotIndex: 1,
      reason: "wrong-input-side",
      position: receiver.position,
      relatedPosition: source.position
    });
  });

  it("lets an accepting edge override a stale target rejection", () => {
    const source = building({ x: 1, y: 1 }, 1, {
      itemId: "item.iron-ore"
    });
    const receiver = building({ x: 2, y: 1 }, 1, {
      state: "invalid-input",
      reason: "wrong-input-side",
      lastRejection: rejection(
        "wrong-input-side",
        source.position
      )
    });
    const simulation = flowSource(
      [source, receiver],
      [
        acceptingEdge(
          source.position,
          buildingTarget(receiver),
          "item.iron-ore"
        ),
        unknownEdge(receiver.position, {
          kind: "empty",
          position: { x: 3, y: 1 }
        })
      ]
    );

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        source.position
      )?.firstFailure
    ).toBeNull();
  });

  it("does not let a farther rejection overtake B", () => {
    const source = building({ x: 1, y: 1 }, 1, {
      itemId: "item.iron-ore"
    });
    const receiver = building({ x: 2, y: 1 }, 1, {
      itemId: "item.iron-ore"
    });
    const next = building({ x: 3, y: 1 }, 1);
    const simulation = flowSource(
      [source, receiver, next],
      [
        disconnectedEdge(
          source.position,
          buildingTarget(receiver),
          "item.iron-ore"
        ),
        rejectedEdge(
          receiver.position,
          buildingTarget(next),
          "item.iron-ore",
          "wrong-input-side"
        )
      ]
    );

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        source.position
      )?.firstFailure
    ).toMatchObject({
      slotIndex: 1,
      reason: "no-receiver",
      position: receiver.position
    });
  });

  it("places a second-edge failure at C", () => {
    const source = building({ x: 1, y: 1 }, 1, {
      itemId: "item.iron-ore"
    });
    const receiver = building({ x: 2, y: 1 }, 1, {
      itemId: "item.iron-ore"
    });
    const next = building({ x: 3, y: 1 }, 1);
    const simulation = flowSource(
      [source, receiver, next],
      [
        acceptingEdge(
          source.position,
          buildingTarget(receiver),
          "item.iron-ore"
        ),
        rejectedEdge(
          receiver.position,
          buildingTarget(next),
          "item.iron-ore",
          "unsupported-item"
        )
      ]
    );

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        source.position
      )?.firstFailure
    ).toMatchObject({
      slotIndex: 2,
      reason: "unsupported-item",
      position: next.position
    });
  });

  it.each([
    ["disconnected-output", "disconnected-output"],
    ["blocked-output", "blocked-output"]
  ] as const)(
    "uses the %s fallback only while the shared edge is unknown",
    (state, reason) => {
      const source = building({ x: 1, y: 1 }, 1, {
        state
      });
      const simulation = flowSource(
        [source],
        [
          unknownEdge(source.position, {
            kind: "empty",
            position: { x: 2, y: 1 }
          })
        ]
      );

      expect(
        projectLocalFlowDiagnostic(
          simulation,
          source.position
        )?.firstFailure
      ).toMatchObject({
        slotIndex: 1,
        reason,
        position: { x: 2, y: 1 }
      });
    }
  );

  it("preserves an unknown upstream coordinate instead of inventing one", () => {
    const source = building({ x: 1, y: 1 }, 1, {
      runtimeKind: "tuner",
      state: "invalid-input",
      reason: "unsupported-item",
      lastRejection: rejection("unsupported-item", null)
    });
    const simulation = flowSource(
      [source],
      [
        unknownEdge(source.position, {
          kind: "empty",
          position: { x: 2, y: 1 }
        })
      ]
    );

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        source.position
      )?.firstFailure
    ).toEqual({
      slotIndex: 0,
      reason: "unsupported-item",
      position: source.position,
      relatedPosition: null
    });
  });
});
