import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { describe, expect, it, vi } from "vitest";
import {
  GameSession
} from "../src/application/session/game-session";

describe("GameSession ephemeral QA mode", () => {
  it("uses the supplied simulation and reset factory without slots or persistence", async () => {
    const initial = new Simulation(
      0x53_33_21,
      SIMULATION_CONTENT
    );
    expect(
      initial.placeBuilding(
        "building.belt",
        { x: 7, y: 7 },
        1
      )
    ).toMatchObject({ ok: true });
    const resetFactory = vi.fn(
      () =>
        new Simulation(
          0x53_33_22,
          SIMULATION_CONTENT
        )
    );
    const session = GameSession.createEphemeralQa(
      initial,
      resetFactory
    );
    const beforeSave = session.simulation.serializeSave();

    expect(session.simulation).toBe(initial);
    expect(session.saveManagement).toEqual({
      available: false,
      operationPending: false,
      backend: null,
      activeSlotId: "",
      slots: [],
      protectedRecovery: null
    });
    await expect(session.save()).resolves.toBe("saved");
    expect(session.simulation.serializeSave()).toBe(beforeSave);
    expect(() => session.createSlot("forbidden")).toThrow(
      expect.objectContaining({ code: "storage-unavailable" })
    );

    expect(session.reset()).toBe(true);
    expect(resetFactory).toHaveBeenCalledTimes(1);
    expect(session.simulation).not.toBe(initial);
    expect(session.simulation.snapshot()).toMatchObject({
      seed: 0x53_33_22,
      buildings: []
    });
    await expect(session.save()).resolves.toBe("saved");
  });

  it("does not change the existing repository-free production fallback", async () => {
    const initial = new Simulation(
      0x53_33_23,
      SIMULATION_CONTENT
    );
    const session = new GameSession(initial, null);

    await expect(session.save()).resolves.toBe(
      "storage-unavailable"
    );
    expect(session.reset()).toBe(true);
    expect(session.simulation).not.toBe(initial);
  });

  it("fails closed when the reset factory changes content authority", () => {
    const initial = new Simulation(
      0x53_33_24,
      SIMULATION_CONTENT
    );
    const session = GameSession.createEphemeralQa(
      initial,
      () =>
        new Simulation(0x53_33_25, {
          ...SIMULATION_CONTENT,
          contentVersion: "qa.mismatched-content.1",
          rulesetVersion: "qa.mismatched-rules.1"
        })
    );

    expect(() => session.reset()).toThrow(
      /must preserve content and ruleset versions/
    );
    expect(session.simulation).toBe(initial);
  });
});
