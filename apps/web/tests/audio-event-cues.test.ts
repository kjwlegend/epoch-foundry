import type {
  DomainEvent,
  DomainEventEnvelope
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  createAudioCueThrottleState,
  throttleAudioCues,
  type AudioCue
} from "../src/presentation/audio/audio-cue-model";
import { selectAudioCues } from "../src/presentation/audio/audio-event-cues";

describe("current domain event audio mapping", () => {
  it("maps commands, status edges, unlocks, and objectives", () => {
    const events: DomainEvent[] = [
      {
        type: "building.placed",
        buildingId: "building.extractor",
        position: { x: 1, y: 2 },
        direction: 1
      },
      {
        type: "building.rotated",
        buildingId: "building.extractor",
        position: { x: 1, y: 2 },
        from: 1,
        to: 2
      },
      {
        type: "building.removed",
        buildingId: "building.extractor",
        position: { x: 1, y: 2 }
      },
      {
        type: "building.output-blocked",
        buildingId: "building.extractor",
        position: { x: 1, y: 2 }
      },
      {
        type: "building.output-unblocked",
        buildingId: "building.extractor",
        position: { x: 1, y: 2 }
      },
      {
        type: "content.unlocked",
        unlockId: "unlock.extraction.forestry",
        grantedContentIds: ["building.extractor.forestry"]
      },
      {
        type: "objective.completed",
        objectiveId: "objective.research.wood"
      },
      {
        type: "objective.rate-qualified",
        objectiveId: "objective.research.wood"
      },
      {
        type: "objective.rate-grace-started",
        objectiveId: "objective.research.wood"
      },
      {
        type: "objective.rate-recovered",
        objectiveId: "objective.research.wood"
      },
      {
        type: "objective.rate-reset",
        objectiveId: "objective.research.wood"
      }
    ];

    expect(
      selectAudioCues(events.map((event, index) =>
        envelope(event, 20 + index, index)
      )).map((cue) => cue.id)
    ).toEqual([
      "audio.ui.building.place",
      "audio.ui.building.rotate",
      "audio.ui.building.remove",
      "audio.status.output-blocked",
      "audio.status.output-unblocked",
      "audio.progression.content-unlocked",
      "audio.objective.complete",
      "audio.objective.rate-qualified",
      "audio.objective.rate-grace-started",
      "audio.objective.rate-recovered",
      "audio.objective.rate-reset"
    ]);
  });

  it("uses one unlock milestone when objective completion grants content", () => {
    const cues = selectAudioCues([
      envelope(
        {
          type: "objective.completed",
          objectiveId: "objective.research.wood"
        },
        60,
        0
      ),
      envelope(
        {
          type: "content.unlocked",
          unlockId: "unlock.extraction.forestry",
          grantedContentIds: ["building.extractor.forestry"]
        },
        60,
        1
      ),
      envelope(
        {
          type: "content.unlocked",
          unlockId: "unlock.material-conversion",
          grantedContentIds: [
            "building.processor.material-converter"
          ]
        },
        60,
        2
      )
    ]);

    expect(cues.map((cue) => cue.id)).toEqual([
      "audio.progression.content-unlocked"
    ]);
  });

  it("maps only current recipe pairs and fails closed for retired phase content", () => {
    const events: DomainEvent[] = [
      {
        type: "recipe.started",
        buildingId: "building.processor.material-converter",
        recipeId: "recipe.saw-wood-plank",
        position: { x: 1, y: 1 }
      },
      {
        type: "recipe.completed",
        buildingId: "building.processor.material-converter",
        recipeId: "recipe.saw-wood-plank",
        position: { x: 1, y: 1 }
      },
      {
        type: "recipe.started",
        buildingId: "building.processor.material-converter",
        recipeId: "recipe.phase-tuning",
        position: { x: 2, y: 1 }
      },
      {
        type: "building.placed",
        buildingId: "building.phase-tuner",
        position: { x: 3, y: 1 },
        direction: 1
      },
      {
        type: "recipe.completed",
        buildingId: "building.phase-tuner",
        recipeId: "recipe.phase-tuning",
        position: { x: 3, y: 1 }
      },
      {
        type: "item.extracted",
        buildingId: "building.phase-tuner",
        itemId: "item.raw-pulse",
        position: { x: 3, y: 1 }
      },
      {
        type: "content.unlocked",
        unlockId: "unlock.phase-tuning",
        grantedContentIds: ["building.phase-tuner"]
      },
      {
        type: "objective.completed",
        objectiveId: "objective.phase-tuning"
      }
    ];

    expect(
      selectAudioCues(
        events.map((event, index) =>
          envelope(event, 80 + index, index)
        )
      ).map((cue) => cue.id)
    ).toEqual([
      "audio.machine.processor.start",
      "audio.machine.processor.complete"
    ]);
  });

  it("maps current input rejection and processed delivery while ignoring raw deliveries", () => {
    const events: DomainEvent[] = [
      {
        type: "building.input-rejected",
        buildingId: "building.processor.material-converter",
        position: { x: 2, y: 3 },
        itemId: "item.iron-ore",
        reason: "wrong-input-side"
      },
      {
        type: "item.delivered",
        itemId: "item.wood-plank"
      },
      {
        type: "item.delivered",
        itemId: "item.wood"
      },
      {
        type: "item.delivered",
        itemId: "item.raw-pulse"
      },
      {
        type: "item.delivered",
        itemId: "item.harmonic-pulse"
      }
    ];

    expect(
      selectAudioCues(
        events.map((event, index) =>
          envelope(event, 85 + index, index)
        )
      ).map((cue) => cue.id)
    ).toEqual([
      "audio.status.input-rejected",
      "audio.delivery.processed"
    ]);
  });

  it("lets invalid legacy unlocks neither suppress nor occupy a current milestone", () => {
    const invalidOnly = selectAudioCues([
      envelope(
        {
          type: "objective.completed",
          objectiveId: "objective.research.wood"
        },
        90,
        0
      ),
      envelope(
        {
          type: "content.unlocked",
          unlockId: "unlock.phase-tuning",
          grantedContentIds: ["building.phase-tuner"]
        },
        90,
        1
      )
    ]);
    const invalidBeforeCurrent = selectAudioCues([
      envelope(
        {
          type: "content.unlocked",
          unlockId: "unlock.phase-tuning",
          grantedContentIds: ["building.phase-tuner"]
        },
        91,
        0
      ),
      envelope(
        {
          type: "content.unlocked",
          unlockId: "unlock.extraction.forestry",
          grantedContentIds: ["building.extractor.forestry"]
        },
        91,
        1
      )
    ]);

    expect(invalidOnly.map((cue) => cue.id)).toEqual([
      "audio.objective.complete"
    ]);
    expect(invalidBeforeCurrent.map((cue) => cue.id)).toEqual([
      "audio.progression.content-unlocked"
    ]);
  });
});

describe("audio event aggregation and fixed-window throttling", () => {
  it("collapses one building's same-tick extraction batch to one cue", () => {
    const events = [
      extractedEvent(1, 80, 0, 4, 2),
      extractedEvent(2, 80, 1, 4, 2),
      extractedEvent(3, 80, 2, 4, 2),
      extractedEvent(4, 80, 3, 7, 2),
      extractedEvent(5, 81, 0, 4, 2)
    ];

    const cues = selectAudioCues(events);

    expect(cues).toHaveLength(3);
    expect(
      cues.every(
        (cue) =>
          cue.id ===
          "audio.machine.extractor.surface-mine.collect.coal"
      )
    ).toBe(true);
  });

  it("does not let an invalid extraction occupy a valid same-tick batch", () => {
    const events: DomainEventEnvelope[] = [
      envelope(
        {
          type: "item.extracted",
          buildingId: "building.extractor.surface-mine",
          itemId: "item.raw-pulse",
          position: { x: 4, y: 2 }
        },
        82,
        0
      ),
      extractedEvent(2, 82, 1, 4, 2)
    ];

    expect(
      selectAudioCues(events).map((cue) => cue.id)
    ).toEqual([
      "audio.machine.extractor.surface-mine.collect.coal"
    ]);
  });

  it("turns 50 concurrent same-type extractors into one restrained cue", () => {
    const events = Array.from({ length: 50 }, (_, index) =>
      extractedEvent(index + 1, 100, index, index, 0)
    );
    const initial = createAudioCueThrottleState();

    const result = throttleAudioCues(
      selectAudioCues(events),
      1_000,
      initial
    );

    expect(result.accepted).toHaveLength(1);
    expect(initial).toEqual(createAudioCueThrottleState());
  });

  it("caps mixed extraction cues at four per 180 ms window", () => {
    const cues = Array.from({ length: 10 }, (_, index) =>
      uniqueExtractionCue(index)
    );
    const first = throttleAudioCues(
      cues,
      2_000,
      createAudioCueThrottleState()
    );
    const stillInside = throttleAudioCues(
      [uniqueExtractionCue(20)],
      2_179,
      first.state
    );
    const nextWindow = throttleAudioCues(
      [uniqueExtractionCue(21)],
      2_180,
      stillInside.state
    );

    expect(first.accepted).toHaveLength(4);
    expect(stillInside.accepted).toHaveLength(0);
    expect(nextWindow.accepted).toHaveLength(1);
  });
});

function extractedEvent(
  eventId: number,
  tick: number,
  sequenceInTick: number,
  x: number,
  y: number
): DomainEventEnvelope {
  return {
    eventId,
    tick,
    sequenceInTick,
    event: {
      type: "item.extracted",
      buildingId: "building.extractor.surface-mine",
      itemId: "item.coal",
      position: { x, y }
    }
  };
}

function envelope(
  event: DomainEvent,
  tick: number,
  sequenceInTick = 0
): DomainEventEnvelope {
  return {
    eventId: tick * 100 + sequenceInTick,
    tick,
    sequenceInTick,
    event
  };
}

function uniqueExtractionCue(index: number): AudioCue {
  return {
    id: `audio.test.extraction.${index}`,
    group: "extraction",
    minimumGapMs: 120,
    tones: [
      {
        delayMs: 0,
        durationMs: 70,
        startFrequencyHz: 200 + index,
        endFrequencyHz: 190 + index,
        gain: 0.3,
        wave: "triangle"
      }
    ]
  };
}
