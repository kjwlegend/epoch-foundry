import type { BuildingOperatingState } from "@fluxloom/sim";
import type { UiMessageKey } from "../../localization/ui-messages-zh-cn";
import type { LocalFlowDiagnostic } from "../../application/inspection/local-flow-diagnostic";

export type LocalFlowFailureReason = NonNullable<
  LocalFlowDiagnostic["firstFailure"]
>["reason"];

export type LocalFlowConnectionStatus =
  LocalFlowDiagnostic["connections"][number]["status"];

const FAILURE_REASON_KEYS: Readonly<
  Record<LocalFlowFailureReason, UiMessageKey>
> = {
  "missing-input": "ui.local-flow.reason.missing-input",
  "wrong-input-side": "ui.local-flow.reason.wrong-input-side",
  "unsupported-item": "ui.local-flow.reason.unsupported-item",
  "target-full": "ui.local-flow.reason.target-full",
  "no-receiver": "ui.local-flow.reason.no-receiver",
  "disconnected-output":
    "ui.local-flow.reason.disconnected-output",
  "blocked-output": "ui.local-flow.reason.blocked-output"
};

const FAILURE_ACTION_KEYS: Readonly<
  Record<LocalFlowFailureReason, UiMessageKey>
> = {
  "missing-input": "ui.local-flow.action.missing-input",
  "wrong-input-side":
    "ui.local-flow.action.wrong-input-side",
  "unsupported-item":
    "ui.local-flow.action.unsupported-item",
  "target-full": "ui.local-flow.action.target-full",
  "no-receiver": "ui.local-flow.action.no-receiver",
  "disconnected-output":
    "ui.local-flow.action.disconnected-output",
  "blocked-output":
    "ui.local-flow.action.blocked-output"
};

const CONNECTION_STATUS_KEYS: Readonly<
  Record<LocalFlowConnectionStatus, UiMessageKey>
> = {
  accepting: "ui.local-flow.connection.accepting",
  rejected: "ui.local-flow.connection.rejected",
  disconnected: "ui.local-flow.connection.disconnected",
  unknown: "ui.local-flow.connection.unknown",
  terminal: "ui.local-flow.connection.terminal"
};

const OPERATING_STATE_KEYS: Readonly<
  Record<BuildingOperatingState, UiMessageKey>
> = {
  ready: "ui.state.ready",
  collecting: "ui.state.collecting",
  regrowing: "ui.state.regrowing",
  "deep-extracting": "ui.state.deep-extracting",
  moving: "ui.state.moving",
  "waiting-input": "ui.state.waiting-input",
  processing: "ui.state.processing",
  "ready-to-output": "ui.state.ready-to-output",
  "disconnected-output": "ui.state.disconnected-output",
  "blocked-output": "ui.state.blocked-output",
  "invalid-input": "ui.state.invalid-input"
};

export function failureReasonKey(
  reason: LocalFlowFailureReason
): UiMessageKey {
  return FAILURE_REASON_KEYS[reason];
}

export function failureActionKey(
  reason: LocalFlowFailureReason
): UiMessageKey {
  return FAILURE_ACTION_KEYS[reason];
}

export function connectionStatusKey(
  status: LocalFlowConnectionStatus
): UiMessageKey {
  return CONNECTION_STATUS_KEYS[status];
}

export function operatingStateKey(
  state: BuildingOperatingState
): UiMessageKey {
  return OPERATING_STATE_KEYS[state];
}

export function localFlowResultState(
  diagnostic: LocalFlowDiagnostic
): "failure" | "unknown" | "clear" {
  if (diagnostic.firstFailure) return "failure";
  if (
    diagnostic.connections.some(
      (connection) => connection.status === "unknown"
    ) ||
    diagnostic.slots.some(
      (slot) => slot.entity.kind === "unknown"
    )
  ) {
    return "unknown";
  }
  return "clear";
}
