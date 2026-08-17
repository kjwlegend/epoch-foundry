import {
  blockedEdgeAndRemovalScenario,
  rejectionMatrixScenario,
  rotationRecoveryScenario
} from "./single-output-v6-oracle-diagnostic-scenarios";
import {
  directionalBeltTransfers,
  multiCellReceiverScenario,
  receiverCompetitionScenario,
  sameTickReservationScenario
} from "./single-output-v6-oracle-routing-scenarios";
import {
  standardLineScenario
} from "./single-output-v6-oracle-standard-scenario";

export const SINGLE_OUTPUT_V6_COVERAGE = [
  "standard extractor-belt-processor-belt-hub line",
  "belt-to-belt transfer",
  "stable receiver competition",
  "same-tick receiver reservation",
  "no-receiver rejection",
  "target-full rejection",
  "wrong-input-side rejection",
  "unsupported-item rejection",
  "all four directions",
  "multi-cell receiver through a secondary occupied cell",
  "39/40 blocked-output edge",
  "rotation recovery",
  "removal recovery",
  "777-tick checkpoint",
  "2,000-tick continuation"
] as const;

export function buildSingleOutputV6Gameplay() {
  return {
    standardLine: standardLineScenario(),
    directionalBeltTransfers: directionalBeltTransfers(),
    receiverCompetition: receiverCompetitionScenario(),
    sameTickReservation: sameTickReservationScenario(),
    rejectionMatrix: rejectionMatrixScenario(),
    blockedEdgeAndRemoval: blockedEdgeAndRemovalScenario(),
    rotationRecovery: rotationRecoveryScenario(),
    multiCellReceiver: multiCellReceiverScenario()
  };
}
