import {
  type MvpGateEvidence,
  type MvpRequirementResult
} from "./mvp-era-transition-contract";
import { newObservation, requirementResult } from "./mvp-evidence-assertions";

export function evaluateScope(
  evidence: MvpGateEvidence
): MvpRequirementResult {
  const { scope } = evidence;
  const observation = newObservation();
  if (!scope.candidateManifestPresent) observation.missing.push("frozen candidate manifest");
  if (scope.excludedFeatureViolations.length > 0) {
    observation.violations.push(
      `excluded feature violations=${scope.excludedFeatureViolations.join(",")}`
    );
  }
  if (scope.formalAssetsIncluded) observation.violations.push("formal assets entered MVP");
  if (scope.formalAudioIncluded) observation.violations.push("formal audio entered MVP");
  if (scope.homepageIncluded) observation.violations.push("homepage entered MVP");
  return requirementResult(
    "REQ-V5-MVP-007",
    evidence,
    observation,
    "MVP excludes iron, generic upgrades, precision splitter, residents, full Frontier, formal assets/audio and homepage"
  );
}
