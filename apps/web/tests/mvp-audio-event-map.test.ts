import type {
  DomainEvent,
  DomainEventEnvelope
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { selectAudioCues } from "../src/presentation/audio/audio-event-cues";

describe("MVP public audio event map", () => {
  it("maps legal placement to the reviewed placement cue", () => {
    const [cue] = selectAudioCues([
      envelope({
        type: "building.placed",
        buildingId: "building.extractor",
        position: { x: 0, y: 0 },
        direction: 1
      })
    ]);

    expect(cue?.id).toBe("audio.ui.building.place");
    expect(cue?.assetId).toBe("audio.ui.building.place");
  });

  it("filters wood completion by the real processor and recipe pair", () => {
    const matching = selectAudioCues([
      envelope({
        type: "recipe.completed",
        buildingId: "building.processor.material-converter",
        recipeId: "recipe.saw-wood-plank",
        position: { x: 1, y: 1 }
      })
    ]);
    const nonMatching = selectAudioCues([
      envelope({
        type: "recipe.completed",
        buildingId: "building.extractor",
        recipeId: "recipe.saw-wood-plank",
        position: { x: 1, y: 1 }
      })
    ]);

    expect(matching).toHaveLength(1);
    expect(matching[0]?.assetId).toBe(
      "audio.machine.wood-processing.complete"
    );
    expect(nonMatching).toEqual([]);
  });
});

function envelope(event: DomainEvent): DomainEventEnvelope {
  return {
    eventId: 1,
    tick: 1,
    sequenceInTick: 0,
    event
  };
}
