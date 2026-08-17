import { describe, expect, it } from "vitest";
import { inspectMvpBaselineRuntime } from "../mvp-era-transition-baseline";
import { evaluateCivilizationRequirements } from "../mvp-civilization-evaluator";
import {
  MVP_EVENT_SEQUENCE,
  type MvpCivilizationEvidence,
  type MvpEventEvidence,
  type MvpFrontierContinuityCheckpointEvidence,
  type MvpGateEvidence
} from "../mvp-era-transition-contract";

describe("MVP Frontier continuity evaluator", () => {
  it("returns insufficient evidence when any required checkpoint is missing", () => {
    const civilization = completeCivilization();
    const evidence = withCivilization({
      ...civilization,
      frontierContinuityCheckpoints:
        civilization.frontierContinuityCheckpoints.slice(0, -1)
    });
    const result = eraResult(evidence);

    expect(result.status).toBe("INSUFFICIENT-EVIDENCE");
    expect(result.details).toContain(
      "missing=Frontier continuity checkpoint=supply-recovered"
    );
  });

  it.each(FRONTIER_CHECKPOINT_IDS)(
    "fails when active era rolls back at %s",
    (checkpointId) => {
      const civilization = completeCivilization();
      const rollback = withCivilization({
        ...civilization,
        frontierContinuityCheckpoints: civilization.frontierContinuityCheckpoints.map(
          (checkpoint) =>
            checkpoint.checkpointId === checkpointId
              ? { ...checkpoint, activeEraId: "era.fireseed" }
              : checkpoint
        )
      });

      expect(eraResult(rollback).status).toBe("FAIL");
      expect(eraResult(rollback).details).toContain(
        `Frontier active era at ${checkpointId}=era.fireseed expected=era.frontier`
      );
    }
  );

  it.each(FRONTIER_CHECKPOINT_IDS)(
    "fails when a one-time event re-emits at %s",
    (checkpointId) => {
      const civilization = completeCivilization();
      const reemission = withCivilization({
        ...civilization,
        frontierContinuityCheckpoints: civilization.frontierContinuityCheckpoints.map(
          (checkpoint) =>
            checkpoint.checkpointId === checkpointId
              ? { ...checkpoint, events: transitionEvents() }
              : checkpoint
        )
      });

      expect(eraResult(reemission).status).toBe("FAIL");
      expect(eraResult(reemission).details).toContain(
        `Frontier era or grant event re-emitted at ${checkpointId}`
      );
    }
  );

  it("fails when V8 restore loses paused/lost state", () => {
    const civilization = completeCivilization();
    const restoreLost = withCivilization({
      ...civilization,
      frontierContinuityCheckpoints: civilization.frontierContinuityCheckpoints.map(
        (checkpoint) =>
          checkpoint.checkpointId === "v8-restore"
            ? { ...checkpoint, pausedOrLost: false }
            : checkpoint
      )
    });

    expect(eraResult(restoreLost).status).toBe("FAIL");
    expect(eraResult(restoreLost).details).toContain(
      "Frontier v8-restore did not remain paused/lost"
    );
  });

  it("passes complete Frontier/grants/readiness continuity evidence", () => {
    const result = eraResult(withCivilization(completeCivilization()));

    expect(result.status).toBe("PASS");
  });
});

const FRONTIER_CHECKPOINT_IDS = [
  "frontier-activated",
  "outage-grace-1-80",
  "outage-tick-81",
  "v8-restore",
  "supply-recovered"
] as const;

function eraResult(evidence: MvpGateEvidence) {
  return evaluateCivilizationRequirements(evidence).find(
    ({ id }) => id === "REQ-V5-MVP-004"
  )!;
}

function withCivilization(
  civilization: MvpCivilizationEvidence
): MvpGateEvidence {
  const baseline = inspectMvpBaselineRuntime();
  return { ...baseline, civilization };
}

function completeCivilization(): MvpCivilizationEvidence {
  const baseline = inspectMvpBaselineRuntime().civilization;
  return {
    ...baseline,
    technologyCompleted: "technology.fireseed.basic-construction",
    activeEraBeforeConfirm: "era.fireseed",
    activeEraAfterConfirm: "era.frontier",
    transitionAuthorizationTick: 100,
    activationTick: 100,
    confirmationRequired: true,
    capabilityIds: ["capability.frontier.outpost-operations"],
    objectiveIds: ["objective.frontier.maintain-outpost"],
    events: transitionEvents(),
    frontierActiveEraAfterOutage: "era.frontier",
    frontierOutageNoEraRollback: true,
    frontierOutageTicks: 81,
    frontierOutagePausedOrLost: true,
    frontierV8RestoreActiveEra: "era.frontier",
    frontierV8RestoreCapabilityIds: ["capability.frontier.outpost-operations"],
    frontierV8RestoreObjectiveIds: ["objective.frontier.maintain-outpost"],
    frontierV8RestoreReadiness: "null",
    frontierV8RestoreEvents: [],
    frontierContinuityCheckpoints: continuityCheckpoints()
  };
}

function continuityCheckpoints(): MvpFrontierContinuityCheckpointEvidence[] {
  return [
    checkpoint("frontier-activated", 100, 100, false),
    checkpoint("outage-grace-1-80", 1, 80, false),
    checkpoint("outage-tick-81", 81, 81, true),
    checkpoint("v8-restore", 82, 82, true),
    checkpoint("supply-recovered", 400, 400, false)
  ];
}

function checkpoint(
  checkpointId: MvpFrontierContinuityCheckpointEvidence["checkpointId"],
  tickStart: number,
  tickEnd: number,
  pausedOrLost: boolean
): MvpFrontierContinuityCheckpointEvidence {
  return {
    checkpointId,
    tickStart,
    tickEnd,
    activeEraId: "era.frontier",
    capabilityIds: ["capability.frontier.outpost-operations"],
    objectiveIds: ["objective.frontier.maintain-outpost"],
    readiness: "null",
    pausedOrLost,
    events: []
  };
}

function transitionEvents(): MvpEventEvidence[] {
  return MVP_EVENT_SEQUENCE.map((type, index) => ({
    type,
    eventId: `frontier-event-${index + 1}`,
    tick: 100,
    sequenceInTick: index + 4
  }));
}
