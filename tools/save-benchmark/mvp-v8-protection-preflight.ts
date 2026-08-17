import type { MvpSaveEvidenceV2 } from "../playtest/mvp-save-evidence-contract";
import { loadMvpSaveBoundaryProbe } from "./mvp-v8-protection-candidate-loader";
import type { MvpV8ProtectionProbe } from "./mvp-v8-protection-cases";
import { collectSaveProbeEvidence } from "./mvp-v8-protection-runner";

export function runMvpV8ProtectionPreflight(): Promise<MvpSaveEvidenceV2>;
export function runMvpV8ProtectionPreflight(options: {
  readonly probe: MvpV8ProtectionProbe;
}): Promise<MvpSaveEvidenceV2>;
export function runMvpV8ProtectionPreflight(options: {
  readonly adapterPath?: string;
  readonly probe?: MvpV8ProtectionProbe;
} = {}): Promise<MvpSaveEvidenceV2> {
  return collectProbe(options);
}

async function collectProbe(options: {
  readonly adapterPath?: string;
  readonly probe?: MvpV8ProtectionProbe;
}): Promise<MvpSaveEvidenceV2> {
  const probe = options.probe ?? await loadMvpSaveBoundaryProbe(options.adapterPath);
  return collectSaveProbeEvidence(probe);
}
