import {
  MVP_REQUIRED_CHECKPOINTS,
  type MvpGateEvidence,
  type MvpRequirementResult
} from "./mvp-era-transition-contract";
import {
  evaluateEventPathStability,
  observeEventSequence
} from "./mvp-event-evidence";
import { newObservation, requirementResult } from "./mvp-evidence-assertions";
import { evaluatePerformance } from "./mvp-performance-evaluator";

export function evaluateDeterminism(
  evidence: MvpGateEvidence
): MvpRequirementResult {
  const { replay } = evidence;
  const observation = newObservation();
  if (!replay.sameSeedReplay) observation.violations.push("same-seed replay differs");
  if (!replay.sameCommandReplay) observation.violations.push("same-command replay differs");
  if (!replay.stateHash) observation.missing.push("final authoritative state hash");
  if (
    replay.hashSource !== "public-domain-state-hash" &&
    replay.hashSource !== "canonical-v8-encode-bytes"
  ) observation.missing.push("allowed authoritative hash source");
  if (replay.hashAlgorithm !== "sha256") observation.missing.push("SHA-256 hash algorithm");
  if (!replay.hashInput) observation.missing.push("hash byte source");
  observeEventSequence(observation, replay.eventSequence, "replay event stream");
  if (replay.eventPaths.length !== 3) observation.missing.push("canonical, V8 round-trip and +2,000 tick event paths");
  for (const path of ["canonical-replay", "v8-round-trip", "continued-2000-ticks"] as const) {
    const pathEvidence = replay.eventPaths.find((item) => item.path === path);
    if (!pathEvidence) observation.missing.push(`event path=${path}`);
    else observeEventSequence(observation, pathEvidence.events, `${path} event stream`);
  }
  evaluateEventPathStability(observation, replay.eventPaths);
  if (replay.checkpoints.length !== MVP_REQUIRED_CHECKPOINTS.length) observation.missing.push("all seven checkpoint records");
  for (const checkpointId of MVP_REQUIRED_CHECKPOINTS) {
    const checkpoint = replay.checkpoints.find(({ checkpointId: actual }) => actual === checkpointId);
    if (!checkpoint) {
      observation.missing.push(`checkpoint=${checkpointId}`);
      continue;
    }
    if (checkpoint.expectedStateHash === null || checkpoint.actualStateHash === null) observation.missing.push(`checkpoint=${checkpointId} expected/actual hash`);
    else if (checkpoint.expectedStateHash !== checkpoint.actualStateHash) observation.violations.push(`checkpoint=${checkpointId} hash mismatch`);
    if (checkpoint.tick === null) observation.missing.push(`checkpoint=${checkpointId} tick`);
    if (checkpoint.hashSource !== "public-domain-state-hash" && checkpoint.hashSource !== "canonical-v8-encode-bytes") observation.missing.push(`checkpoint=${checkpointId} allowed hash source`);
    if (checkpoint.hashAlgorithm !== "sha256") observation.missing.push(`checkpoint=${checkpointId} SHA-256 algorithm`);
    if (!checkpoint.hashInput) observation.missing.push(`checkpoint=${checkpointId} hash input`);
  }
  evaluatePerformance(observation, evidence);
  return requirementResult(
    "REQ-V5-MVP-008",
    evidence,
    observation,
    "same seed/replay/save continuation and stable event order at every checkpoint"
  );
}
