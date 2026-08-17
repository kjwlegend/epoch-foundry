import { describe, expect, it } from "vitest";
import {
  createExtractorRecoveryTimelines
} from "../extractor-recovery-timelines";

describe("extractor recovery timelines", () => {
  it("creates real disconnected and blocked recovery transitions", () => {
    const timelines = createExtractorRecoveryTimelines();
    const disconnected = timelines.find(
      (timeline) => timeline.id === "disconnected"
    );
    const blocked = timelines.find(
      (timeline) => timeline.id === "blocked"
    );

    expect(disconnected?.before.extractorState).toBe(
      "disconnected-output"
    );
    expect(disconnected?.after.extractorState).not.toBe(
      "disconnected-output"
    );
    expect(disconnected?.after.delivered).toBeGreaterThan(
      disconnected?.before.delivered ?? Number.POSITIVE_INFINITY
    );
    expect(blocked?.before.extractorState).toBe(
      "blocked-output"
    );
    expect(blocked?.after.extractorState).not.toBe(
      "blocked-output"
    );
    expect(blocked?.after.delivered).toBeGreaterThan(
      blocked?.before.delivered ?? Number.POSITIVE_INFINITY
    );
    expect(
      blocked?.beforeEvents.some(
        ({ event }) =>
          event.type === "building.output-blocked" &&
          event.buildingId === "building.extractor"
      )
    ).toBe(true);
    expect(
      blocked?.recoveryEvents.some(
        ({ event }) =>
          event.type === "building.output-unblocked" &&
          event.buildingId === "building.extractor"
      )
    ).toBe(true);
  });

  it("replays to identical save hashes", () => {
    const first = createExtractorRecoveryTimelines();
    const second = createExtractorRecoveryTimelines();

    expect(
      first.map(({ before, after }) => [
        before.saveSha256,
        after.saveSha256
      ])
    ).toEqual(
      second.map(({ before, after }) => [
        before.saveSha256,
        after.saveSha256
      ])
    );
  });
});
