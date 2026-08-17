import {
  DOMAIN_REPLAY_CHECKPOINT_IDS,
  FRONTIER_CONTINUITY_CHECKPOINT_IDS,
  MVP_DOMAIN_FIXTURE,
  CONTINUATION_TICKS,
  SAMPLE_TICKS,
  SIM_TICK_BUDGET_MS,
  SIM_UPS,
  WARMUP_TICKS
} from "./mvp-domain-benchmark-fixture";
import type {
  MvpFrontierContinuityEvidence,
  MvpInstrumentationEvidence,
  MvpReplayRun
} from "./mvp-domain-benchmark-fixture";
import { sameJson } from "./mvp-domain-benchmark-model";
import type {
  MvpOwnerRequest
} from "./mvp-domain-benchmark-report-model";
import type { MvpSaveStageReport } from "./mvp-domain-benchmark-save";
import {
  type MvpBenchmarkStatus,
  type MvpSampleStatistics
} from "./mvp-domain-benchmark-model";

export function validateSegmentedEventOrder(
  events: readonly { readonly eventId: number; readonly tick: number; readonly sequenceInTick: number }[],
  segmentStartIndices: readonly number[],
  expectedSegmentCount: number
): boolean {
  if (
    segmentStartIndices.length !== expectedSegmentCount ||
    expectedSegmentCount < 1 ||
    segmentStartIndices[0] !== 0
  ) return false;
  let priorSegmentLastTick = -1;
  for (let segment = 0; segment < expectedSegmentCount; segment += 1) {
    const start = segmentStartIndices[segment];
    const end = segmentStartIndices[segment + 1] ?? events.length;
    if (
      start === undefined ||
      !Number.isInteger(start) ||
      start < 0 ||
      end < start ||
      end > events.length ||
      (segment > 0 && start <= (segmentStartIndices[segment - 1] ?? -1))
    ) return false;
    let previousEventId = 0;
    let previousTick = -1;
    let previousSequenceInTick = -1;
    for (let index = start; index < end; index += 1) {
      const event = events[index];
      if (!event || event.tick < previousTick || event.tick < priorSegmentLastTick) {
        return false;
      }
      if (
        event.eventId <= previousEventId ||
        (event.tick === previousTick && event.sequenceInTick <= previousSequenceInTick)
      ) return false;
      previousEventId = event.eventId;
      previousTick = event.tick;
      previousSequenceInTick = event.sequenceInTick;
    }
    if (previousTick >= 0) priorSegmentLastTick = previousTick;
  }
  return true;
}

export function replayStatusFor(
  measuredRun: MvpReplayRun,
  instrumentationParity: MvpInstrumentationEvidence,
  frontierContinuity: MvpFrontierContinuityEvidence
): MvpBenchmarkStatus {
  if (!expectedDomainReplayShape(measuredRun)) {
    return "INSUFFICIENT-EVIDENCE";
  }
  if (!measuredRun.baseEventOrderValid || !measuredRun.civilizationEventOrderValid) {
    return "FAIL";
  }
  if (measuredRun.physicalRouteStatus !== "PASS") return "FAIL";
  if (instrumentationParity.harnessSelfCheck === "FAIL") return "FAIL";
  if (frontierContinuity.status === "FAIL") return "FAIL";
  return MVP_DOMAIN_FIXTURE.acceptanceReady ? "PASS" : "INSUFFICIENT-EVIDENCE";
}

export function expectedDomainReplayShape(run: MvpReplayRun): boolean {
  return (
    run.checkpoints.length === DOMAIN_REPLAY_CHECKPOINT_IDS.length &&
    run.checkpoints.every((checkpoint, index) =>
      checkpoint.id === DOMAIN_REPLAY_CHECKPOINT_IDS[index]
    ) &&
    run.tickSamples.length === SAMPLE_TICKS &&
    run.instrumentationCollectionEnabled === true &&
    run.baseEventOrderValid &&
    run.civilizationEventOrderValid &&
    run.noCrossRestoreEventIdAuthority &&
    run.noCrossChannelOrderingClaim &&
    run.baseEventSegmentStartIndices.length === 2 &&
    run.civilizationEventSegmentStartIndices.length === 2 &&
    run.physicalRouteStatus === "PASS" &&
    sameJson(
      run.checkpoints.map((checkpoint) => checkpoint.commandCountAtCheckpoint),
      [2, 6, 7, 7, 8, 8, 8]
    ) &&
    orderedCommandSequence(run.commandSequence) &&
    SIM_UPS === 20 &&
    WARMUP_TICKS > 0 &&
    CONTINUATION_TICKS === 2_000
  );
}

function orderedCommandSequence(sequence: readonly string[]): boolean {
  const indexOf = (prefix: string): number =>
    sequence.findIndex((command) => command.startsWith(prefix));
  const outage = indexOf("route.remove:validator.woodRoute");
  const recovery = indexOf("route.rebuild:validator.woodRoute");
  const transition = indexOf("transition.authorize:");
  const save = indexOf("save:Simulation.serializeSaveGameV8");
  const continuation = indexOf("simulation.tick:2000-continuation");
  return outage >= 0 && recovery > outage && transition > recovery &&
    save > transition && continuation > save;
}

export function fullPlayablePerfBlockers(): readonly string[] {
  return [
    "MVP civilization panel/transition are not consumed by the production Web App composition on this candidate.",
    "Native browser IndexedDB Save V8 commit/read, construct and first-render markers are not exposed by a public QA boundary.",
    "Web/Pixi headed hardware-player update/render/draw-call/visible-object/texture/GPU-memory and input paths are not exposed for the MVP.",
    "Ten-minute browser soak for heap/GC/Pixi pool/texture/DOM/listener trends is not exposed.",
    "Acceptance manifest is planned: checkpoint ticks and expected state hashes are not frozen.",
    "Combined public Simulation evidence is domain-only; Web, native IndexedDB, first-render and memory gates remain insufficient evidence."
  ].filter((reason) => reason.length > 0);
}

export function buildOwnerRequests(input: {
  readonly save: MvpSaveStageReport;
  readonly replayStatus: MvpBenchmarkStatus;
  readonly frontierContinuity: MvpFrontierContinuityEvidence;
  readonly fullPlayableBlockers: readonly string[];
}): readonly MvpOwnerRequest[] {
  const requests: MvpOwnerRequest[] = [];
  if (input.save.status === "FAIL") {
    requests.push({
      owner: "AG-04",
      priority: "P0",
      reason: "Public combined Simulation Save V8 or load stages exceeded their target.",
      requestedBoundary: "Provide encode/validate/decode/construct attribution; IDB and first-render remain AG-05-owned."
    });
  }
  if (input.frontierContinuity.status === "FAIL") {
    requests.push({
      owner: "AG-04",
      priority: "P0",
      reason: "Public combined Simulation Frontier outage/restore continuity did not hold.",
      requestedBoundary: "Preserve era.frontier, exact capability/objective grants, readiness null and no transition/grant re-emission across outage and V8 restore."
    });
  }
  requests.push({
    owner: "AG-05",
    priority: "P1",
    reason: `Full playable performance gate remains IE: ${input.fullPlayableBlockers.join("; ")}`,
    requestedBoundary: "Expose a QA-only public composition boundary for physical transport-to-supply, normal/skip/mute/reduced-motion/missing-placeholder, headed Pixi/input, IDB stages, first-render and ten-minute soak without changing domain authority."
  });
  requests.push({
    owner: "AG-11",
    priority: "P1",
    reason: "The public Content validator and combined Simulation harness are executable, but the acceptance manifest is still planned; current domain outputs are diagnostic only and must not be frozen as full acceptance.",
    requestedBoundary: "After the Web-integrated batch, freeze the full acceptance checkpoint ticks, exact Simulation.serializeSaveGameV8 UTF-8 SHA-256 values, separate channel order and authoritative counts with AG-11."
  });
  return requests;
}

export function aggregateStatus(
  statuses: readonly MvpBenchmarkStatus[]
): MvpBenchmarkStatus {
  if (statuses.includes("FAIL")) return "FAIL";
  return "INSUFFICIENT-EVIDENCE";
}

export function roundStatistics(
  statistics: MvpSampleStatistics
): MvpSampleStatistics {
  return {
    ...statistics,
    averageMs: roundNullable(statistics.averageMs),
    p50Ms: roundNullable(statistics.p50Ms),
    p95Ms: roundNullable(statistics.p95Ms),
    p99Ms: roundNullable(statistics.p99Ms),
    maxMs: roundNullable(statistics.maxMs)
  };
}

export function diagnosticSimObservation(
  tick: MvpSampleStatistics
): {
  readonly status: MvpBenchmarkStatus;
  readonly observedBelowBudget: boolean | null;
  readonly thresholdObservation: {
    readonly p95Ms: number | null;
    readonly budgetMs: number;
    readonly belowBudget: boolean | null;
    readonly overBudget: boolean | null;
  };
} {
  const observedBelowBudget =
    tick.p95Ms === null ? null : tick.p95Ms < SIM_TICK_BUDGET_MS;
  return {
    status: "INSUFFICIENT-EVIDENCE",
    observedBelowBudget,
    thresholdObservation: {
      p95Ms: tick.p95Ms,
      budgetMs: SIM_TICK_BUDGET_MS,
      belowBudget: observedBelowBudget,
      overBudget: tick.p95Ms === null ? null : tick.p95Ms >= SIM_TICK_BUDGET_MS
    }
  };
}

export const diagnosticSimShape = {
  diagnosticOnly: true,
  notAcceptanceEvidence: true,
  thresholdEvaluation: "not-evaluated-public-domain-input" as const,
  ups: SIM_UPS,
  warmupSamples: WARMUP_TICKS
} as const;

function roundNullable(value: number | null): number | null {
  return value === null ? null : Math.round(value * 1000) / 1000;
}
