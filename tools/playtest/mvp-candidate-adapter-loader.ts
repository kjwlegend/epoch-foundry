import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { inspectMvpBaselineRuntime } from "./mvp-era-transition-baseline";
import {
  MVP_GATE_ADAPTER_ENV,
  type MvpCandidateEvidenceProvider,
  type MvpGateEvidence
} from "./mvp-era-transition-contract";

export async function collectMvpGateEvidence(
  requestedAdapterPath?: string
): Promise<MvpGateEvidence> {
  const adapterPath = requestedAdapterPath ?? process.env[MVP_GATE_ADAPTER_ENV];
  if (!adapterPath) return inspectMvpBaselineRuntime();
  try {
    const loaded = (await import(
      pathToFileURL(resolve(adapterPath)).href
    )) as Partial<MvpCandidateEvidenceProvider>;
    if (
      loaded.evidenceVersion !== 1 ||
      typeof loaded.collectMvpGateEvidence !== "function"
    ) {
      throw new Error(
        "adapter must export evidenceVersion=1 and collectMvpGateEvidence()"
      );
    }
    const evidence = await loaded.collectMvpGateEvidence();
    if (evidence.source !== "candidate-adapter") {
      throw new Error("adapter evidence source must be candidate-adapter");
    }
    if (
      evidence.provenance.verification !== "candidate-self-report" &&
      evidence.provenance.verification !== "qa-independent-probe"
    ) {
      throw new Error(
        "candidate evidence provenance must identify self-report or QA independent probe"
      );
    }
    return {
      ...evidence,
      provenance: {
        verification: "candidate-self-report",
        probeId: null,
        measuredAtIso: evidence.provenance.measuredAtIso,
        measuredRequirements: []
      }
    };
  } catch (error) {
    const baseline = inspectMvpBaselineRuntime();
    return {
      ...baseline,
      adapterError: error instanceof Error ? error.message : String(error)
    };
  }
}
