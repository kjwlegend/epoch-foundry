import {
  MVP_SCENARIO_ID,
  MVP_SCENARIO_VERSION,
  type MvpGateEvidence,
  type MvpRequirementResult
} from "./mvp-era-transition-contract";
import {
  expectPosition,
  expectValue,
  newObservation,
  requirementResult,
  sameBounds
} from "./mvp-evidence-assertions";

export function evaluateScenario(
  evidence: MvpGateEvidence
): MvpRequirementResult {
  const { scenario } = evidence;
  const observation = newObservation();
  expectValue(observation, scenario.scenarioId, MVP_SCENARIO_ID, "scenarioId");
  expectValue(
    observation,
    scenario.scenarioVersion,
    MVP_SCENARIO_VERSION,
    "scenarioVersion"
  );
  if (scenario.bounds === null) {
    observation.missing.push("playableBounds");
  } else if (!sameBounds(scenario.bounds)) {
    observation.violations.push(
      "playableBounds are not exactly [-50,49] on both axes"
    );
  }
  expectValue(observation, scenario.cellCount, 10_000, "cellCount");
  expectPosition(observation, scenario.hubPosition, { x: 0, y: 0 }, "hub");
  expectPosition(
    observation,
    scenario.outpostPosition,
    { x: 12, y: 8 },
    "outpost"
  );
  if (scenario.seed === null || !scenario.seedFrozen) {
    observation.missing.push("frozen scenario seed");
  }
  if (!scenario.validatorPassed) {
    observation.missing.push("content validator clearance for (12,8)");
  }
  if (!scenario.outOfBoundsRejectedAtomically) {
    observation.violations.push(
      "out-of-bounds placement was not atomically rejected"
    );
  }
  return requirementResult(
    "REQ-V5-MVP-001",
    evidence,
    observation,
    "100×100 scenario and atomic bounds rejection"
  );
}
