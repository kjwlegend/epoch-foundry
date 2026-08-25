import { describe, expect, it } from "vitest";
import { GameSession } from "../src/application/session/game-session";
import { MVP_V12_SIMULATION_PROFILE } from "../src/application/session/save-exchange";
import { TrackingSaveRepository } from "./support/tracking-save-repository";

describe("GameSession save slot facts", () => {
  it("keeps healthy historical facts visible when the active save is protected", async () => {
    const healthySimulation =
      MVP_V12_SIMULATION_PROFILE.createSimulation();
    const healthySerialized =
      MVP_V12_SIMULATION_PROFILE.serializeSimulation(
        healthySimulation
      );
    const driftedValue = JSON.parse(healthySerialized) as Record<
      string,
      unknown
    >;
    driftedValue.contentVersion = "materials.retired-test-tuple";
    const driftedSerialized = JSON.stringify(driftedValue);
    expect(() =>
      MVP_V12_SIMULATION_PROFILE.simulationFromSerialized(
        driftedSerialized
      )
    ).toThrow();

    const repository = new TrackingSaveRepository(
      driftedSerialized
    );
    const healthySlot = await repository.createSlot(
      "Healthy",
      healthySerialized
    );
    await repository.setActiveSlot("slot.default");
    const session = new GameSession(
      MVP_V12_SIMULATION_PROFILE.createSimulation(),
      repository,
      {
        slotId: "slot.default",
        slotName: "Workshop 1",
        reason: "unreadable",
        serialized: driftedSerialized
      },
      MVP_V12_SIMULATION_PROFILE
    );

    await session.refreshSlotFacts();

    expect(
      session.saveManagement.slotFacts?.["slot.default"]
        ?.civilizationEraId
    ).toBe("era.fireseed");
    expect(
      session.saveManagement.slotLoadable?.["slot.default"]
    ).toBe(false);
    expect(
      session.saveManagement.slotFacts?.[healthySlot.id]
        ?.civilizationEraId
    ).toBe("era.fireseed");
    expect(
      session.saveManagement.slotLoadable?.[healthySlot.id]
    ).toBe(true);
  });
});
