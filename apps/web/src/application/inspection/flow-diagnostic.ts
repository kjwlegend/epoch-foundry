import type {
  LocalFlowDiagnostic
} from "./local-flow-diagnostic";
import type {
  SplitterFlowDiagnostic
} from "./splitter-flow-model";

export type FlowDiagnostic =
  | LocalFlowDiagnostic
  | SplitterFlowDiagnostic;

export function isSplitterFlowDiagnostic(
  diagnostic: FlowDiagnostic
): diagnostic is SplitterFlowDiagnostic {
  return "kind" in diagnostic && diagnostic.kind === "splitter";
}
