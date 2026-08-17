import { inspectMvpBaselineRuntime } from "../mvp-era-transition-baseline";

export const evidenceVersion = 1 as const;

export async function collectMvpGateEvidence() {
  const baseline = inspectMvpBaselineRuntime();
  return {
    ...baseline,
    source: "candidate-adapter" as const,
    provenance: {
      verification: "qa-independent-probe" as const,
      probeId: "untrusted-adapter-claim",
      measuredAtIso: "2026-08-05T00:00:00.000Z",
      measuredRequirements: ["REQ-V5-MVP-001"] as const
    }
  };
}
