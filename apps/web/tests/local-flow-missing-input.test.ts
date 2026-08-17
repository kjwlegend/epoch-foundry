import { describe, expect, it } from "vitest";
import {
  projectLocalFlowDiagnostic
} from "../src/application/inspection/local-flow-diagnostic";
import {
  building,
  flowSource,
  rejection,
  unknownEdge
} from "./local-flow-test-fixtures";

describe("local flow missing input diagnosis", () => {
  it("marks a selected waiting processor at A without changing unknown edges", () => {
    const processor = building({ x: 5, y: 4 }, 1, {
      runtimeKind: "tuner",
      state: "waiting-input"
    });
    const simulation = flowSource(
      [processor],
      [
        unknownEdge(processor.position, {
          kind: "empty",
          position: { x: 6, y: 4 }
        })
      ]
    );

    const projected = projectLocalFlowDiagnostic(
      simulation,
      processor.position
    );

    expect(projected?.firstFailure).toEqual({
      slotIndex: 0,
      reason: "missing-input",
      position: processor.position,
      relatedPosition: null
    });
    expect(
      projected?.connections.map(
        (connection) => connection.status
      )
    ).toEqual(["unknown", "unknown"]);
    expect(
      projected?.connections.map(
        (connection) => connection.itemId
      )
    ).toEqual([null, null]);
  });

  it("does not report missing input for an ordinary ready building", () => {
    const ready = building({ x: 5, y: 4 }, 1, {
      state: "ready"
    });
    const simulation = flowSource(
      [ready],
      [
        unknownEdge(ready.position, {
          kind: "empty",
          position: { x: 6, y: 4 }
        })
      ]
    );

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        ready.position
      )?.firstFailure
    ).toBeNull();
  });

  it("keeps invalid input authoritative rather than replacing it with missing input", () => {
    const invalid = building({ x: 5, y: 4 }, 1, {
      runtimeKind: "tuner",
      state: "invalid-input",
      reason: "unsupported-item",
      lastRejection: rejection(
        "unsupported-item",
        { x: 4, y: 4 }
      )
    });
    const simulation = flowSource(
      [invalid],
      [
        unknownEdge(invalid.position, {
          kind: "empty",
          position: { x: 6, y: 4 }
        })
      ]
    );

    expect(
      projectLocalFlowDiagnostic(
        simulation,
        invalid.position
      )?.firstFailure
    ).toEqual({
      slotIndex: 0,
      reason: "unsupported-item",
      position: invalid.position,
      relatedPosition: { x: 4, y: 4 }
    });
  });

  it("projects waiting input stably without mutating simulation facts", () => {
    const processor = building({ x: 5, y: 4 }, 1, {
      runtimeKind: "tuner",
      state: "waiting-input"
    });
    const edge = unknownEdge(processor.position, {
      kind: "empty",
      position: { x: 6, y: 4 }
    });
    const simulation = flowSource([processor], [edge]);
    const before = JSON.stringify({ processor, edge });

    const first = projectLocalFlowDiagnostic(
      simulation,
      processor.position
    );
    const second = projectLocalFlowDiagnostic(
      simulation,
      processor.position
    );

    expect(second).toEqual(first);
    expect(JSON.stringify({ processor, edge })).toBe(before);
  });
});
