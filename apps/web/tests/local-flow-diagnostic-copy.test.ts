import { describe, expect, it } from "vitest";
import type { BuildingOperatingState } from "@fluxloom/sim";
import { translate } from "../src/localization/messages";
import {
  connectionStatusKey,
  failureActionKey,
  failureReasonKey,
  localFlowResultState,
  operatingStateKey,
  type LocalFlowConnectionStatus,
  type LocalFlowFailureReason
} from "../src/ui/building-inspector/diagnostic-copy";

describe("local flow diagnostic copy", () => {
  it.each<LocalFlowFailureReason>([
    "missing-input",
    "wrong-input-side",
    "unsupported-item",
    "target-full",
    "no-receiver",
    "disconnected-output",
    "blocked-output"
  ])("provides a reason and recovery action for %s", (reason) => {
    for (const locale of ["zh-CN", "en"] as const) {
      const reasonCopy = translate(
        failureReasonKey(reason),
        locale
      );
      const actionCopy = translate(
        failureActionKey(reason),
        locale
      );
      expect(reasonCopy).not.toContain("ui.local-flow");
      expect(actionCopy).not.toContain("ui.local-flow");
      expect(reasonCopy.trim()).not.toBe("");
      expect(actionCopy.trim()).not.toBe("");
      expect(reasonCopy).not.toBe(actionCopy);
    }
  });

  it.each<LocalFlowConnectionStatus>([
    "accepting",
    "rejected",
    "disconnected",
    "unknown",
    "terminal"
  ])("gives connection state %s visible copy", (status) => {
    expect(
      translate(connectionStatusKey(status), "zh-CN")
    ).not.toContain("ui.local-flow");
    expect(
      translate(connectionStatusKey(status), "en")
    ).not.toContain("ui.local-flow");
  });

  it("states that unknown evidence is pending verification in both locales", () => {
    expect(
      translate(connectionStatusKey("unknown"), "zh-CN")
    ).toContain("待验证");
    expect(
      translate(connectionStatusKey("unknown"), "en")
    ).toContain("Pending verification");
    expect(
      translate("ui.local-flow.unknown.detail", "zh-CN")
    ).toContain("材料");
    expect(
      translate("ui.local-flow.unknown.detail", "en")
    ).toContain("material");
  });

  it("keeps every operating state available to the schematic", () => {
    expect(operatingStateKey("invalid-input")).toBe(
      "ui.state.invalid-input"
    );
    expect(operatingStateKey("blocked-output")).toBe(
      "ui.state.blocked-output"
    );
  });

  it.each<BuildingOperatingState>([
    "ready",
    "collecting",
    "regrowing",
    "deep-extracting",
    "moving",
    "waiting-input",
    "processing",
    "ready-to-output",
    "disconnected-output",
    "blocked-output",
    "invalid-input"
  ])("localizes operating state %s in both locales", (state) => {
    const key = operatingStateKey(state);
    for (const locale of ["zh-CN", "en"] as const) {
      const copy = translate(key, locale);
      expect(copy).not.toBe(key);
      expect(copy.trim()).not.toBe("");
    }
  });

  it("does not announce unknown evidence as a clear path", () => {
    const diagnostic = {
      slots: [
        {
          position: { x: 0, y: 0 },
          entity: {
            kind: "building",
            buildingId: "building.belt",
            runtimeKind: "belt",
            operatingState: "ready",
            itemId: null,
            direction: 1
          }
        },
        {
          position: { x: 1, y: 0 },
          entity: { kind: "empty" }
        },
        {
          position: { x: 2, y: 0 },
          entity: { kind: "unknown" }
        }
      ],
      connections: [
        {
          status: "unknown",
          itemId: null,
          reason: "no-current-output-item"
        },
        {
          status: "unknown",
          itemId: null,
          reason: "no-current-output-item"
        }
      ],
      firstFailure: null
    } as const;

    expect(localFlowResultState(diagnostic)).toBe("unknown");
    expect(
      localFlowResultState({
        ...diagnostic,
        slots: [
          diagnostic.slots[0],
          {
            position: { x: 1, y: 0 },
            entity: { kind: "hub" }
          },
          { position: null, entity: { kind: "terminal" } }
        ],
        connections: [
          {
            status: "accepting",
            itemId: "item.wood",
            reason: null
          },
          {
            status: "terminal",
            itemId: null,
            reason: null
          }
        ]
      })
    ).toBe("clear");
  });
});
