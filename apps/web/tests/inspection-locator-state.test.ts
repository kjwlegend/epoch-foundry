import { describe, expect, it } from "vitest";
import type {
  LocalFlowDiagnostic
} from "../src/application/inspection/local-flow-diagnostic";
import {
  createInspectionLocatorState,
  isInspectionLocatorCurrent
} from "../src/ui/building-inspector/inspection-locator-state";

describe("inspection locator state", () => {
  const diagnostic = {
    slots: [
      {
        position: { x: -6, y: 0 },
        entity: { kind: "empty" }
      },
      {
        position: { x: -5, y: 0 },
        entity: { kind: "empty" }
      },
      {
        position: { x: -4, y: 0 },
        entity: { kind: "empty" }
      }
    ],
    connections: [
      { status: "unknown", itemId: null, reason: null },
      { status: "unknown", itemId: null, reason: null }
    ],
    firstFailure: null
  } as const satisfies LocalFlowDiagnostic;

  it("stays current only for the same selection and target cell", () => {
    const locator = createInspectionLocatorState(
      1,
      { x: -6, y: 0 },
      { x: -5, y: 0 }
    );

    expect(
      isInspectionLocatorCurrent(
        locator,
        { x: -6, y: 0 },
        diagnostic
      )
    ).toBe(true);
    expect(
      isInspectionLocatorCurrent(
        locator,
        { x: -5, y: 0 },
        diagnostic
      )
    ).toBe(false);
    expect(
      isInspectionLocatorCurrent(locator, null, diagnostic)
    ).toBe(false);
  });

  it("invalidates when the projected target changes or disappears", () => {
    const locator = createInspectionLocatorState(
      1,
      { x: -6, y: 0 },
      { x: -5, y: 0 }
    );
    const changed = {
      ...diagnostic,
      slots: [
        diagnostic.slots[0],
        {
          position: { x: -5, y: 1 },
          entity: { kind: "empty" }
        },
        diagnostic.slots[2]
      ]
    } as const satisfies LocalFlowDiagnostic;

    expect(
      isInspectionLocatorCurrent(
        locator,
        { x: -6, y: 0 },
        changed
      )
    ).toBe(false);
    expect(
      isInspectionLocatorCurrent(
        locator,
        { x: -6, y: 0 },
        null
      )
    ).toBe(false);
  });
});
