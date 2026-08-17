import {
  createMissingSaveEvidenceV2,
  type MvpSaveEvidenceV2,
  type MvpV2BackendEvidence,
  type MvpV2VersionEvidence
} from "../playtest/mvp-save-evidence-contract";
import {
  isV2Probe,
  type MvpV8ProtectionProbe
} from "./mvp-v8-protection-cases";

export function collectSaveProbeEvidence(
  probe?: MvpV8ProtectionProbe
): Promise<MvpSaveEvidenceV2> {
  return isV2Probe(probe) ? collectV2SaveProbeEvidence(probe) : Promise.resolve(createMissingSaveEvidenceV2());
}

async function collectV2SaveProbeEvidence(
  probe: MvpV8ProtectionProbe
): Promise<MvpSaveEvidenceV2> {
  try {
    const [localStorage, indexedDb] = await Promise.all([
      probe.collectLocalStorage(),
      probe.collectIndexedDb()
    ]);
    return {
      evidenceVersion: 2,
      coverage: probe.coverage,
      validationBoundary: probe.validationBoundary,
      versions: probe.versions,
      localStorage,
      indexedDb
    };
  } catch {
    return createMissingSaveEvidenceV2();
  }
}

export type {
  MvpSaveEvidenceV2,
  MvpV2BackendEvidence,
  MvpV2VersionEvidence
};
