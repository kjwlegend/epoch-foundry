import type {
  MvpGateEvidence,
  MvpRequirementResult
} from "./mvp-era-transition-contract";
import { evaluateEraContinuity } from "./mvp-era-continuity-evaluator";
import { evaluateHeadquarters } from "./mvp-headquarters-evaluator";
import { evaluateOutpostSupply } from "./mvp-outpost-supply-evaluator";

export function evaluateCivilizationRequirements(
  evidence: MvpGateEvidence
): readonly MvpRequirementResult[] {
  return [
    evaluateHeadquarters(evidence),
    evaluateOutpostSupply(evidence),
    evaluateEraContinuity(evidence)
  ];
}
