import type { CivilizationEvent, CivilizationEventEnvelope } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { selectCivilizationAudioCues } from "../src/presentation/audio/civilization-audio-cues";

describe("MVP civilization audio mapping", () => {
  it("maps the canonical headquarters, outpost, supply, and era events", () => {
    const events: CivilizationEvent[] = [
      {
        type: "headquarters.level-completed",
        headquartersId: "headquarters.mvp.core-01",
        levelId: "headquarters-level.fireseed-awakened"
      },
      {
        type: "settlement.stage-completed",
        settlementId: "settlement.mvp.outpost-01",
        stageId: "settlement-stage.outpost"
      },
      {
        type: "settlement.supply-qualified",
        targetId: "supply-target.settlement.mvp-outpost-01",
        itemId: "item.wood-plank",
        currentRatePerMinute: 18,
        targetRatePerMinute: 18
      },
      {
        type: "settlement.supply-lost",
        targetId: "supply-target.settlement.mvp-outpost-01",
        itemId: "item.wood-plank",
        reason: "grace-expired"
      },
      { type: "era.qualified", eraId: "era.frontier" },
      {
        type: "era.transition-authorized",
        fromEraId: "era.fireseed",
        toEraId: "era.frontier"
      },
      { type: "era.activated", eraId: "era.frontier" }
    ];

    expect(
      selectCivilizationAudioCues(
        events.map((event, index) => envelope(event, index, 0))
      ).map(
        (cue) => cue.id
      )
    ).toEqual([
      "audio.civilization.headquarters.complete",
      "audio.civilization.outpost.complete",
      "audio.civilization.supply.qualified",
      "audio.civilization.supply.interrupted",
      "audio.civilization.era.qualified",
      "audio.ui.era.confirmed",
      "audio.civilization.era.activated"
    ]);
  });

  it("fails closed for non-canonical payloads and does not invent a UI event", () => {
    const events: CivilizationEventEnvelope[] = [
      envelope({
        type: "era.activated",
        eraId: "era.starseed"
      }, 1),
      envelope({
        type: "settlement.stage-completed",
        settlementId: "settlement.future.outpost",
        stageId: "settlement-stage.outpost"
      }, 2),
      envelope({
        type: "content.unlocked",
        grantedContentIds: ["capability.frontier.outpost-operations"]
      }, 3)
    ];

    expect(selectCivilizationAudioCues(events)).toEqual([]);
  });

  it("deduplicates the same public event envelope", () => {
    const event = envelope(
      {
        type: "era.qualified",
        eraId: "era.frontier"
      },
      8
    );

    expect(
      selectCivilizationAudioCues([event, event]).map(
        (cue) => cue.id
      )
    ).toEqual(["audio.civilization.era.qualified"]);
  });

  it("applies same-tick era dominance without inventing a replacement cue", () => {
    const events: CivilizationEventEnvelope[] = [
      envelope({
        type: "settlement.supply-qualified",
        targetId: "supply-target.settlement.mvp-outpost-01",
        itemId: "item.wood-plank",
        currentRatePerMinute: 18,
        targetRatePerMinute: 18
      }, 12, 0),
      envelope({ type: "era.qualified", eraId: "era.frontier" }, 12, 1),
      envelope({
        type: "era.transition-authorized",
        fromEraId: "era.fireseed",
        toEraId: "era.frontier"
      }, 12, 2),
      envelope({
        type: "headquarters.level-completed",
        headquartersId: "headquarters.mvp.core-01",
        levelId: "headquarters-level.fireseed-awakened"
      }, 12, 3),
      envelope({
        type: "era.activated",
        eraId: "era.frontier"
      }, 12, 4),
      envelope({
        type: "settlement.supply-lost",
        targetId: "supply-target.settlement.mvp-outpost-01",
        itemId: "item.wood-plank",
        reason: "grace-expired"
      }, 12, 5)
    ];

    expect(
      selectCivilizationAudioCues(events).map((cue) => cue.id)
    ).toEqual([
      "audio.civilization.era.activated",
      "audio.civilization.supply.interrupted"
    ]);
  });
});

function envelope(
  event: CivilizationEvent,
  tick: number,
  sequenceInTick = 0
): CivilizationEventEnvelope {
  return {
    eventId: tick * 100 + sequenceInTick,
    tick,
    sequenceInTick,
    event
  };
}
