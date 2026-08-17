import { CONTENT_CATALOG } from "@fluxloom/content";
import type { DomainEventEnvelope } from "@fluxloom/sim";
import {
  defineCue,
  tone,
  type AudioCue
} from "./audio-cue-model";
import { extractionCueFor } from "./extraction-audio-cues";

const CURRENT_BUILDING_IDS = new Set<string>(
  CONTENT_CATALOG.buildings.map((building) => building.id)
);
const CURRENT_OBJECTIVE_IDS = new Set<string>(
  CONTENT_CATALOG.objectives.map((objective) => objective.id)
);
const CURRENT_RECIPE_PROCESSORS = new Set<string>(
  CONTENT_CATALOG.recipes.flatMap((recipe) =>
    recipe.processorBuildingIds.map(
      (buildingId) => `${buildingId}:${recipe.id}`
    )
  )
);
const CURRENT_UNLOCK_GRANTS = new Map(
  CONTENT_CATALOG.unlocks.map((unlock) => [
    unlock.id,
    new Set(unlock.grantedContentIds)
  ])
);

export const INVALID_PLACEMENT_CUE = defineCue(
  "audio.ui.building.invalid",
  "alert",
  120,
  [tone(125, 108, 90, "square", 0.58)],
  "audio.ui.building.invalid",
  100
);

export function selectAudioCues(
  events: readonly DomainEventEnvelope[]
): readonly AudioCue[] {
  const selected: AudioCue[] = [];
  const extractionBatches = new Set<string>();
  const selectedUnlockTicks = new Set<number>();
  const seenEventIds = new Set<number>();
  const unlockTicks = new Set<number>();
  for (const envelope of events) {
    if (
      envelope.event.type === "content.unlocked" &&
      cueForEvent(envelope) !== null
    ) {
      unlockTicks.add(envelope.tick);
    }
  }

  for (const envelope of events) {
    if (seenEventIds.has(envelope.eventId)) continue;
    seenEventIds.add(envelope.eventId);
    const cue = cueForEvent(envelope);
    if (!cue) continue;
    if (envelope.event.type === "item.extracted") {
      const batchKey = extractionBatchKey(envelope);
      if (extractionBatches.has(batchKey)) continue;
      extractionBatches.add(batchKey);
    }
    if (
      envelope.event.type === "objective.completed" &&
      unlockTicks.has(envelope.tick)
    ) {
      continue;
    }
    if (envelope.event.type === "content.unlocked") {
      if (selectedUnlockTicks.has(envelope.tick)) continue;
      selectedUnlockTicks.add(envelope.tick);
    }
    selected.push(cue);
  }

  return selected;
}

function cueForEvent(
  envelope: DomainEventEnvelope
): AudioCue | null {
  const event = envelope.event;
  if (
    "buildingId" in event &&
    !CURRENT_BUILDING_IDS.has(event.buildingId)
  ) {
    return null;
  }
  if (
    (event.type === "recipe.started" ||
      event.type === "recipe.completed") &&
    !CURRENT_RECIPE_PROCESSORS.has(
      `${event.buildingId}:${event.recipeId}`
    )
  ) {
    return null;
  }
  if (
    "objectiveId" in event &&
    !CURRENT_OBJECTIVE_IDS.has(event.objectiveId)
  ) {
    return null;
  }
  if (
    event.type === "content.unlocked" &&
    !isCurrentUnlockEvent(
      event.unlockId,
      event.grantedContentIds
    )
  ) {
    return null;
  }
  if (event.type === "building.placed") {
    return defineCue(
      "audio.ui.building.place",
      "ui-confirmation",
      45,
      [tone(330, 360, 75, "triangle", 0.46)],
      "audio.ui.building.place",
      50
    );
  }
  if (event.type === "building.removed") {
    return defineCue(
      "audio.ui.building.remove",
      "ui-confirmation",
      70,
      [tone(285, 180, 92, "triangle", 0.42)]
    );
  }
  if (event.type === "building.rotated") {
    return defineCue(
      "audio.ui.building.rotate",
      "ui-confirmation",
      55,
      [tone(280, 390, 68, "sine", 0.38)]
    );
  }
  if (event.type === "item.extracted") {
    return extractionCueFor(event.buildingId, event.itemId);
  }
  if (event.type === "recipe.started") {
    return defineCue(
      "audio.machine.processor.start",
      "production",
      100,
      [tone(360, 390, 65, "triangle", 0.34)]
    );
  }
  if (event.type === "recipe.completed") {
    return defineCue(
      "audio.machine.processor.complete",
      "production",
      100,
      [
        tone(540, 620, 108, "sine", 0.32),
        tone(720, 760, 82, "sine", 0.24, 28)
      ],
      event.buildingId === "building.processor.material-converter" &&
        event.recipeId === "recipe.saw-wood-plank"
        ? "audio.machine.wood-processing.complete"
        : "audio.machine.processor.complete",
      40
    );
  }
  if (event.type === "building.input-rejected") {
    return defineCue(
      "audio.status.input-rejected",
      "alert",
      450,
      [tone(155, 132, 120, "square", 0.42)]
    );
  }
  if (event.type === "building.output-blocked") {
    return defineCue(
      "audio.status.output-blocked",
      "alert",
      800,
      [
        tone(190, 146, 160, "sawtooth", 0.34),
        tone(156, 132, 92, "triangle", 0.24, 38)
      ]
    );
  }
  if (event.type === "building.output-unblocked") {
    return defineCue(
      "audio.status.output-unblocked",
      "alert",
      300,
      [tone(320, 420, 90, "triangle", 0.38)]
    );
  }
  if (
    event.type === "item.delivered" &&
    event.itemId === "item.wood-plank"
  ) {
    return defineCue(
      "audio.delivery.processed",
      "production",
      80,
      [tone(680, 760, 90, "sine", 0.3)]
    );
  }
  if (event.type === "content.unlocked") {
    return defineCue(
      "audio.progression.content-unlocked",
      "milestone",
      800,
      [
        tone(420, 560, 180, "triangle", 0.38),
        tone(630, 740, 150, "sine", 0.25, 46)
      ]
    );
  }
  if (event.type === "objective.completed") {
    return defineCue(
      "audio.objective.complete",
      "milestone",
      800,
      [
        tone(560, 700, 220, "triangle", 0.4),
        tone(700, 880, 190, "sine", 0.24, 40)
      ]
    );
  }
  if (event.type === "objective.rate-qualified") {
    return objectiveRateCue("qualified", 500, 560, "sine");
  }
  if (event.type === "objective.rate-grace-started") {
    return objectiveRateCue("grace-started", 240, 210, "square");
  }
  if (event.type === "objective.rate-recovered") {
    return objectiveRateCue("recovered", 360, 460, "triangle");
  }
  if (event.type === "objective.rate-reset") {
    return objectiveRateCue("reset", 190, 150, "sawtooth");
  }
  return null;
}

function objectiveRateCue(
  state: string,
  startFrequencyHz: number,
  endFrequencyHz: number,
  wave: OscillatorType
): AudioCue {
  return defineCue(
    `audio.objective.rate-${state}`,
    "milestone",
    600,
    [
      tone(
        startFrequencyHz,
        endFrequencyHz,
        120,
        wave,
        0.32
      )
    ]
  );
}

function extractionBatchKey(
  envelope: DomainEventEnvelope
): string {
  const event = envelope.event;
  if (event.type !== "item.extracted") {
    throw new Error("Expected item.extracted event");
  }
  return [
    envelope.tick,
    event.buildingId,
    event.position.x,
    event.position.y
  ].join(":");
}

function isCurrentUnlockEvent(
  unlockId: string,
  grantedContentIds: readonly string[]
): boolean {
  const expected = CURRENT_UNLOCK_GRANTS.get(unlockId);
  const uniqueGrantedContentIds = new Set(grantedContentIds);
  return (
    expected !== undefined &&
    uniqueGrantedContentIds.size > 0 &&
    uniqueGrantedContentIds.size === grantedContentIds.length &&
    grantedContentIds.every((contentId) =>
      expected.has(contentId)
    )
  );
}
