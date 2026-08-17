import { collectMvpGateEvidence } from "./mvp-candidate-adapter-loader";
import { evaluateCivilizationRequirements } from "./mvp-civilization-evaluator";
import { evaluateDeterminism } from "./mvp-determinism-evaluator";
import { evaluateSave } from "./mvp-save-evaluator";
import { evaluateScenario } from "./mvp-scenario-evaluator";
import { evaluateScope } from "./mvp-scope-evaluator";
import { evaluateWeb } from "./mvp-web-equivalence-evaluator";
import {
  MVP_GATE_ID,
  MVP_REQUIREMENT_IDS,
  type MvpGateEvidence,
  type MvpPreflightOptions,
  type MvpPreflightVerdict,
  type MvpRequirementResult
} from "./mvp-era-transition-contract";

export async function runMvpEraTransitionPreflight(
  options: MvpPreflightOptions = {}
): Promise<MvpPreflightVerdict> {
  const evidence = options.independentEvidence
    ? acceptReviewedIndependentEvidence(options.independentEvidence)
    : await collectMvpGateEvidence(options.adapterPath);
  const results = evaluateRequirements(evidence);
  const aggregateStatus = results.some(({ status }) => status === "FAIL")
    ? "FAIL"
    : results.every(({ status }) => status === "PASS")
      ? "PASS"
      : "INSUFFICIENT-EVIDENCE";
  const exitCode = aggregateStatus === "PASS" ? 0 : 1;
  const formattedLines = [
    `[${MVP_GATE_ID}] ${aggregateStatus} exit=${exitCode}`,
    ...results.map(formatResult)
  ];
  return {
    gateId: MVP_GATE_ID,
    aggregateStatus,
    exitCode,
    evidence,
    provenance: evidence.provenance,
    results,
    formattedLines
  };
}

function acceptReviewedIndependentEvidence(
  evidence: MvpGateEvidence
): MvpGateEvidence {
  if (
    evidence.source !== "candidate-adapter" ||
    evidence.provenance.verification !== "qa-independent-probe" ||
    evidence.provenance.probeId === null ||
    evidence.provenance.measuredRequirements.length === 0
  ) {
    return {
      ...evidence,
      source: "candidate-adapter",
      adapterError: "independentEvidence requires reviewed qa-independent-probe provenance",
      provenance: {
        verification: "candidate-self-report",
        probeId: null,
        measuredAtIso: evidence.provenance.measuredAtIso,
        measuredRequirements: []
      }
    };
  }
  return evidence;
}

function evaluateRequirements(
  evidence: MvpGateEvidence
): readonly MvpRequirementResult[] {
  const results = [
    evaluateScenario(evidence),
    ...evaluateCivilizationRequirements(evidence),
    evaluateSave(evidence),
    evaluateWeb(evidence),
    evaluateScope(evidence),
    evaluateDeterminism(evidence)
  ] as const;
  if (JSON.stringify(results.map(({ id }) => id)) !== JSON.stringify(MVP_REQUIREMENT_IDS)) {
    throw new Error("MVP evaluator ID set drifted from REQ-V5-MVP-001..008");
  }
  return results;
}

function formatResult(result: MvpRequirementResult): string {
  const details = result.details.length ? ` ${result.details.join("; ")}` : "";
  return `[${result.id}] ${result.status}: ${result.summary}.${details}`;
}
