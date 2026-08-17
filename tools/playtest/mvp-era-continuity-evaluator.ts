import {
  MVP_EVENT_SEQUENCE,
  type MvpGateEvidence,
  type MvpRequirementResult
} from "./mvp-era-transition-contract";
import { observeEventSequence } from "./mvp-event-evidence";
import {
  expectValue,
  newObservation,
  requirementResult,
  sameStringSet
} from "./mvp-evidence-assertions";

const FRONTIER_CONTINUITY_CHECKPOINTS = [
  "frontier-activated",
  "outage-grace-1-80",
  "outage-tick-81",
  "v8-restore",
  "supply-recovered"
] as const;

export function evaluateEraContinuity(
  evidence: MvpGateEvidence
): MvpRequirementResult {
  const { civilization } = evidence;
  const observation = newObservation();
  expectValue(
    observation,
    civilization.technologyCompleted,
    "technology.fireseed.basic-construction",
    "basic-construction technology"
  );
  expectValue(observation, civilization.activeEraBeforeConfirm, "era.fireseed", "era before confirm");
  expectValue(observation, civilization.activeEraAfterConfirm, "era.frontier", "era after confirm");
  if (!civilization.confirmationRequired) observation.missing.push("manual player confirmation");
  if (civilization.transitionAuthorizationTick === null) {
    observation.missing.push("transition authorization tick");
  }
  if (civilization.activationTick === null) observation.missing.push("activation tick");
  if (
    civilization.transitionAuthorizationTick !== null &&
    civilization.activationTick !== null &&
    civilization.activationTick !== civilization.transitionAuthorizationTick
  ) {
    observation.violations.push("frontier activation is not same-tick");
  }
  observeEventSequence(observation, civilization.events, "authoritative event stream");
  if (!civilization.capabilityIds.includes("capability.frontier.outpost-operations")) {
    observation.missing.push("frontier capability grant");
  }
  if (!civilization.objectiveIds.includes("objective.frontier.maintain-outpost")) {
    observation.missing.push("frontier objective activation");
  }
  evaluateFrontierOutageRestore(observation, civilization);
  return requirementResult(
    "REQ-V5-MVP-004",
    evidence,
    observation,
    "player-authorized same-tick Fireseed to Frontier activation"
  );
}

function evaluateFrontierOutageRestore(
  observation: ReturnType<typeof newObservation>,
  civilization: MvpGateEvidence["civilization"]
): void {
  if (civilization.frontierOutageTicks === null) {
    observation.missing.push("Frontier outage duration");
  } else if (civilization.frontierOutageTicks < 81) {
    observation.violations.push(
      `Frontier outage duration=${civilization.frontierOutageTicks} ticks is below 81`
    );
  }
  expectValue(
    observation,
    civilization.frontierActiveEraAfterOutage,
    "era.frontier",
    "active era after Frontier outage"
  );
  if (civilization.frontierOutageNoEraRollback === null) {
    observation.missing.push("Frontier outage no-era-rollback evidence");
  } else if (!civilization.frontierOutageNoEraRollback) {
    observation.violations.push("Frontier era rolled back during outage");
  }
  evaluateFrontierContinuity(observation, civilization);
  if (civilization.frontierOutagePausedOrLost === null) {
    observation.missing.push("Frontier paused/lost state during outage");
  } else if (!civilization.frontierOutagePausedOrLost) {
    observation.violations.push("Frontier outage did not enter paused/lost state");
  }
  expectValue(
    observation,
    civilization.frontierV8RestoreActiveEra,
    "era.frontier",
    "Frontier era after V8 restore"
  );
  if (civilization.frontierV8RestoreCapabilityIds === null) {
    observation.missing.push("Frontier capability grants after V8 restore");
  } else if (
    !sameStringSet(
      civilization.frontierV8RestoreCapabilityIds,
      ["capability.frontier.outpost-operations"]
    )
  ) {
    observation.violations.push("Frontier capability grants changed after V8 restore");
  }
  if (civilization.frontierV8RestoreObjectiveIds === null) {
    observation.missing.push("Frontier objective grants after V8 restore");
  } else if (
    !sameStringSet(
      civilization.frontierV8RestoreObjectiveIds,
      ["objective.frontier.maintain-outpost"]
    )
  ) {
    observation.violations.push("Frontier objective grants changed after V8 restore");
  }
  if (civilization.frontierV8RestoreReadiness === null) {
    observation.missing.push("Frontier readiness null after V8 restore");
  } else if (civilization.frontierV8RestoreReadiness !== "null") {
    observation.violations.push("Frontier readiness was not null after V8 restore");
  }
  if (civilization.frontierV8RestoreEvents === null) {
    observation.missing.push("V8 restore event stream");
  } else if (
    MVP_EVENT_SEQUENCE.some((type) =>
      civilization.frontierV8RestoreEvents?.some((event) => event.type === type)
    )
  ) {
    observation.violations.push("V8 restore re-emitted Frontier era or grant events");
  }
}

function evaluateFrontierContinuity(
  observation: ReturnType<typeof newObservation>,
  civilization: MvpGateEvidence["civilization"]
): void {
  for (const checkpointId of FRONTIER_CONTINUITY_CHECKPOINTS) {
    const checkpoint = civilization.frontierContinuityCheckpoints.find(
      ({ checkpointId: actual }) => actual === checkpointId
    );
    if (!checkpoint) {
      observation.missing.push(`Frontier continuity checkpoint=${checkpointId}`);
      continue;
    }
    if (checkpoint.tickStart === null || checkpoint.tickEnd === null) {
      observation.missing.push(`Frontier checkpoint=${checkpointId} tick range`);
    }
    if (checkpointId === "outage-grace-1-80") {
      if (checkpoint.tickStart !== 1 || checkpoint.tickEnd !== 80) {
        observation.violations.push("Frontier grace checkpoint is not ticks 1..80");
      }
    }
    if (checkpointId === "outage-tick-81" || checkpointId === "v8-restore") {
      if (checkpoint.tickStart !== 81 || checkpoint.tickEnd !== 81) {
        if (checkpointId === "outage-tick-81") {
          observation.violations.push("Frontier paused/lost checkpoint is not tick 81");
        }
      }
      if (checkpoint.pausedOrLost === null) {
        observation.missing.push(`Frontier ${checkpointId} paused/lost state`);
      } else if (!checkpoint.pausedOrLost) {
        observation.violations.push(`Frontier ${checkpointId} did not remain paused/lost`);
      }
    }
    expectValue(
      observation,
      checkpoint.activeEraId,
      "era.frontier",
      `Frontier active era at ${checkpointId}`
    );
    if (checkpoint.capabilityIds === null) {
      observation.missing.push(`Frontier capability grants at ${checkpointId}`);
    } else if (
      !sameStringSet(
        checkpoint.capabilityIds,
        ["capability.frontier.outpost-operations"]
      )
    ) {
      observation.violations.push(`Frontier capability grants changed at ${checkpointId}`);
    }
    if (checkpoint.objectiveIds === null) {
      observation.missing.push(`Frontier objective grants at ${checkpointId}`);
    } else if (
      !sameStringSet(
        checkpoint.objectiveIds,
        ["objective.frontier.maintain-outpost"]
      )
    ) {
      observation.violations.push(`Frontier objective grants changed at ${checkpointId}`);
    }
    if (checkpoint.readiness === null) {
      observation.missing.push(`Frontier readiness at ${checkpointId}`);
    } else if (checkpoint.readiness !== "null") {
      observation.violations.push(`Frontier readiness is not null at ${checkpointId}`);
    }
    if (checkpoint.events === null) {
      observation.missing.push(`Frontier event stream at ${checkpointId}`);
    } else if (
      MVP_EVENT_SEQUENCE.some((type) =>
        checkpoint.events?.some((event) => event.type === type)
      )
    ) {
      observation.violations.push(
        `Frontier era or grant event re-emitted at ${checkpointId}`
      );
    }
  }
}
