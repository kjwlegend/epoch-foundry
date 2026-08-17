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

export function evaluateHeadquarters(
  evidence: MvpGateEvidence
): MvpRequirementResult {
  const { civilization } = evidence;
  const observation = newObservation();
  expectValue(
    observation,
    civilization.headquartersBuildingId,
    "building.hub",
    "headquartersBuildingId"
  );
  expectPosition(
    observation,
    civilization.headquartersPosition,
    { x: 0, y: 0 },
    "HQ"
  );
  expectValue(
    observation,
    civilization.headquartersLevelId,
    "headquarters-level.fireseed-awakened",
    "HQ awakened level"
  );
  expectValue(observation, civilization.headquartersCostPlanks, 4, "HQ plank cost");
  expectValue(
    observation,
    civilization.headquartersCompletionTicks,
    60,
    "HQ completion ticks"
  );
  if (!civilization.headquartersAwakened) {
    observation.violations.push("HQ did not reach awakened state");
  }
  return requirementResult(
    "REQ-V5-MVP-002",
    evidence,
    observation,
    "same hub identity awakens after 4 planks and 60 ticks"
  );
}
