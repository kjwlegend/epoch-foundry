import type { CivilizationEventEnvelope } from "@fluxloom/sim";
import {
  defineCue,
  tone,
  type AudioCue
} from "./audio-cue-model";

const MVP_HEADQUARTERS_ID = "headquarters.mvp.core-01";
const MVP_AWAKENED_HEADQUARTERS_LEVEL_ID =
  "headquarters-level.fireseed-awakened";
const MVP_OUTPOST_ID = "settlement.mvp.outpost-01";
const MVP_OUTPOST_STAGE_ID = "settlement-stage.outpost";
const MVP_OUTPOST_SUPPLY_TARGET_ID =
  "supply-target.settlement.mvp-outpost-01";
const MVP_SUPPLY_ITEM_ID = "item.wood-plank";
const MVP_FIRESEED_ERA_ID = "era.fireseed";
const MVP_FRONTIER_ERA_ID = "era.frontier";

/**
 * Maps only the public MVP civilization events whose payload identifies the
 * reviewed Fireseed → Frontier scenario. Unknown or future domain families
 * remain silent until their real event contract and asset are approved.
 */
export function selectCivilizationAudioCues(
  events: readonly CivilizationEventEnvelope[]
): readonly AudioCue[] {
  const uniqueEvents: CivilizationEventEnvelope[] = [];
  const seenEventIds = new Set<number>();

  for (const envelope of events) {
    if (seenEventIds.has(envelope.eventId)) continue;
    seenEventIds.add(envelope.eventId);
    uniqueEvents.push(envelope);
  }

  const frontierActivationTicks = new Set(
    uniqueEvents
      .filter(
        ({ event }) =>
          event.type === "era.activated" &&
          event.eraId === MVP_FRONTIER_ERA_ID
      )
      .map(({ tick }) => tick)
  );
  const frontierQualificationTicks = new Set(
    uniqueEvents
      .filter(
        ({ event }) =>
          event.type === "era.qualified" &&
          event.eraId === MVP_FRONTIER_ERA_ID
      )
      .map(({ tick }) => tick)
  );

  return uniqueEvents.flatMap((envelope) => {
    const cue = cueForCivilizationEvent(envelope);
    if (!cue) return [];
    if (
      frontierActivationTicks.has(envelope.tick) &&
      isLowerMilestoneForActivation(envelope.event)
    ) {
      return [];
    }
    if (
      frontierQualificationTicks.has(envelope.tick) &&
      envelope.event.type === "settlement.supply-qualified"
    ) {
      return [];
    }
    return [cue];
  });
}

function isLowerMilestoneForActivation(
  event: CivilizationEventEnvelope["event"]
): boolean {
  return (
    event.type === "era.qualified" ||
    event.type === "era.transition-authorized" ||
    event.type === "headquarters.level-completed" ||
    event.type === "settlement.stage-completed"
  );
}

function cueForCivilizationEvent(
  envelope: CivilizationEventEnvelope
): AudioCue | null {
  const event = envelope.event;
  if (
    event.type === "headquarters.level-completed" &&
    event.headquartersId === MVP_HEADQUARTERS_ID &&
    event.levelId === MVP_AWAKENED_HEADQUARTERS_LEVEL_ID
  ) {
    return defineCue(
      "audio.civilization.headquarters.complete",
      "milestone",
      800,
      [
        tone(220, 330, 150, "triangle", 0.34),
        tone(330, 440, 125, "sine", 0.24, 48)
      ],
      "audio.civilization.headquarters.complete",
      70
    );
  }

  if (
    event.type === "settlement.stage-completed" &&
    event.settlementId === MVP_OUTPOST_ID &&
    event.stageId === MVP_OUTPOST_STAGE_ID
  ) {
    return defineCue(
      "audio.civilization.outpost.complete",
      "milestone",
      800,
      [
        tone(280, 392, 145, "triangle", 0.34),
        tone(392, 523, 120, "sine", 0.24, 44)
      ],
      "audio.civilization.outpost.complete",
      70
    );
  }

  if (
    event.type === "settlement.supply-qualified" &&
    event.targetId === MVP_OUTPOST_SUPPLY_TARGET_ID &&
    event.itemId === MVP_SUPPLY_ITEM_ID
  ) {
    return defineCue(
      "audio.civilization.supply.qualified",
      "production",
      800,
      [tone(420, 560, 155, "sine", 0.3)],
      "audio.civilization.supply.qualified",
      60
    );
  }

  if (
    event.type === "settlement.supply-lost" &&
    event.targetId === MVP_OUTPOST_SUPPLY_TARGET_ID &&
    event.itemId === MVP_SUPPLY_ITEM_ID
  ) {
    return defineCue(
      "audio.civilization.supply.interrupted",
      "alert",
      500,
      [
        tone(170, 124, 145, "square", 0.28),
        tone(124, 104, 96, "triangle", 0.2, 42)
      ],
      "audio.civilization.supply.interrupted",
      100
    );
  }

  if (
    event.type === "era.qualified" &&
    event.eraId === MVP_FRONTIER_ERA_ID
  ) {
    return defineCue(
      "audio.civilization.era.qualified",
      "milestone",
      800,
      [tone(450, 600, 170, "triangle", 0.32)],
      "audio.civilization.era.qualified",
      80
    );
  }

  if (
    event.type === "era.transition-authorized" &&
    event.fromEraId === MVP_FIRESEED_ERA_ID &&
    event.toEraId === MVP_FRONTIER_ERA_ID
  ) {
    return defineCue(
      "audio.ui.era.confirmed",
      "ui-confirmation",
      120,
      [tone(330, 440, 120, "triangle", 0.3)],
      "audio.ui.era.confirmed",
      50
    );
  }

  if (
    event.type === "era.activated" &&
    event.eraId === MVP_FRONTIER_ERA_ID
  ) {
    return defineCue(
      "audio.civilization.era.activated",
      "milestone",
      800,
      [
        tone(520, 780, 180, "sine", 0.32),
        tone(780, 1_046, 160, "triangle", 0.24, 52)
      ],
      "audio.civilization.era.activated",
      90,
      ["milestone"]
    );
  }

  return null;
}
