import { describe, expect, it, vi } from "vitest";
import { GameSession } from "../src/application/session/game-session";
import { RuntimeSaveActions } from "../src/application/session/runtime-save-actions";
import { MVP_V12_SIMULATION_PROFILE } from "../src/application/session/save-exchange";
import { TrackingSaveRepository } from "./support/tracking-save-repository";

describe("Runtime save slot switching", () => {
  it("atomically replaces the active V12 Simulation in both directions", async () => {
    const first = MVP_V12_SIMULATION_PROFILE.createSimulation();
    first.tickSteps(3);
    const second = MVP_V12_SIMULATION_PROFILE.createSimulation();
    second.tickSteps(17);
    const repository = new TrackingSaveRepository(
      MVP_V12_SIMULATION_PROFILE.serializeSimulation(first)
    );
    const secondSlot = await repository.createSlot(
      "Second",
      MVP_V12_SIMULATION_PROFILE.serializeSimulation(second)
    );
    await repository.setActiveSlot("slot.default");
    const session = new GameSession(
      first,
      repository,
      null,
      MVP_V12_SIMULATION_PROFILE
    );
    const handleOutcome = vi.fn();
    const actions = new RuntimeSaveActions(session, handleOutcome);

    const switched = await actions.switchTo(secondSlot.id);

    expect(switched.simulationChanged).toBe(true);
    expect(session.saveManagement.activeSlotId).toBe(secondSlot.id);
    expect(session.simulation.tick).toBe(17);
    expect(handleOutcome).toHaveBeenLastCalledWith(switched, true);

    const returned = await actions.switchTo("slot.default");

    expect(returned.simulationChanged).toBe(true);
    expect(session.saveManagement.activeSlotId).toBe("slot.default");
    expect(session.simulation.tick).toBe(3);
  });
});
