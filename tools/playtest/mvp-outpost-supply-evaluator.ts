import type {
  MvpGateEvidence,
  MvpRequirementResult
} from "./mvp-era-transition-contract";
import {
  expectPosition,
  expectValue,
  newObservation,
  requirementResult
} from "./mvp-evidence-assertions";

export function evaluateOutpostSupply(
  evidence: MvpGateEvidence
): MvpRequirementResult {
  const { civilization } = evidence;
  const observation = newObservation();
  expectValue(
    observation,
    civilization.settlementId,
    "settlement.mvp.outpost-01",
    "settlementId"
  );
  expectPosition(
    observation,
    civilization.settlementPosition,
    { x: 12, y: 8 },
    "outpost"
  );
  expectValue(
    observation,
    civilization.settlementStageId,
    "settlement-stage.outpost",
    "outpost stage"
  );
  expectValue(observation, civilization.settlementCostPlanks, 6, "outpost plank cost");
  expectValue(
    observation,
    civilization.settlementCompletionTicks,
    60,
    "outpost completion ticks"
  );
  expectValue(observation, civilization.supplyRatePerMinute, 18, "supply rate per minute");
  expectValue(observation, civilization.supplyWindowTicks, 400, "supply window ticks");
  expectValue(
    observation,
    civilization.supplyQualificationTicks,
    200,
    "supply qualification ticks"
  );
  expectValue(observation, civilization.supplyGraceTicks, 80, "supply grace ticks");
  if (!civilization.deterministicInterruptionRecovery) {
    observation.missing.push("deterministic supply interruption/recovery");
  }
  if (civilization.sixPlankBuildNotSustained === null) {
    observation.missing.push("6-plank construction excluded from sustained supply");
  } else if (!civilization.sixPlankBuildNotSustained) {
    observation.violations.push(
      "6-plank construction incorrectly counted as sustained supply"
    );
  }
  if (civilization.restoredBeforeQualificationRejected === null) {
    observation.missing.push("restored-before-200 qualification rejection");
  } else if (!civilization.restoredBeforeQualificationRejected) {
    observation.violations.push(
      "restored-before-200 state incorrectly satisfied era qualification"
    );
  }
  return requirementResult(
    "REQ-V5-MVP-003",
    evidence,
    observation,
    "fixed outpost construction and sustained plank supply"
  );
}
