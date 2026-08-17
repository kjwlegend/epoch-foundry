import { createHash } from "node:crypto";
import {
  LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS
} from "./local-flow-diagnostic-fixture-definitions";
import {
  LOCAL_FLOW_FIXTURE_SEED,
  LOCAL_FLOW_FIXTURE_TICK,
  type LocalFlowDiagnosticFixture
} from "./local-flow-diagnostic-fixture-model";
import {
  createLocalFlowDiagnosticFixtureSave
} from "./local-flow-diagnostic-fixture-save-builder";
import {
  validateAndCanonicalizeLocalFlowFixture
} from "./local-flow-diagnostic-fixture-validation";

export {
  LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS
} from "./local-flow-diagnostic-fixture-definitions";
export type {
  LocalFlowConnectionStatus,
  LocalFlowDiagnosticFixture,
  LocalFlowDiagnosticFixtureDefinition,
  LocalFlowDiagnosticFixtureId,
  LocalFlowEntityKind,
  LocalFlowFailureReason,
  LocalFlowFixtureGroundTruth
} from "./local-flow-diagnostic-fixture-model";

export function createLocalFlowDiagnosticFixtures():
  readonly LocalFlowDiagnosticFixture[] {
  return LOCAL_FLOW_DIAGNOSTIC_FIXTURE_DEFINITIONS.map(
    (definition) => {
      const serialized =
        validateAndCanonicalizeLocalFlowFixture(
          createLocalFlowDiagnosticFixtureSave(
            definition.id
          ),
          definition
        );
      return {
        ...definition,
        seed: LOCAL_FLOW_FIXTURE_SEED,
        tick: LOCAL_FLOW_FIXTURE_TICK,
        serialized,
        saveSha256: createHash("sha256")
          .update(serialized)
          .digest("hex")
      };
    }
  );
}
