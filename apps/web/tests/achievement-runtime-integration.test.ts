import { describe, expect, it } from "vitest";
import { ACHIEVEMENT_SAVE_SCHEMA_VERSION } from "@fluxloom/sim";
import {
  MVP_V10_SIMULATION_PROFILE,
  MVP_V9_SIMULATION_PROFILE
} from "../src/application/session/save-exchange";

describe("achievement runtime integration", () => {
  it("creates a queryable 40-row V10 world and round trips it without restore events", () => {
    const simulation = MVP_V10_SIMULATION_PROFILE.createSimulation();
    expect(simulation.achievementSnapshot()).toMatchObject({
      summary: { completedTotal: 0, revealedTotal: 40, disclosedTotal: 40 }
    });
    const serialized = MVP_V10_SIMULATION_PROFILE.serializeSimulation(simulation);
    expect(JSON.parse(serialized)).toMatchObject({
      schemaVersion: ACHIEVEMENT_SAVE_SCHEMA_VERSION,
      achievementCatalogVersion: "achievement.current-executable.v1",
      achievementState: { stateVersion: 1, origin: "new-world-v10" }
    });
    const restored = MVP_V10_SIMULATION_PROFILE.simulationFromSerialized(serialized);
    expect(restored.drainAchievementEvents()).toEqual([]);
    expect(MVP_V10_SIMULATION_PROFILE.serializeSimulation(restored)).toBe(serialized);
  });

  it("migrates V9 with byte-exact raw recovery and no completion notification replay", () => {
    const v9 = MVP_V9_SIMULATION_PROFILE.serializeSimulation(
      MVP_V9_SIMULATION_PROFILE.createSimulation()
    );
    const migrated = MVP_V10_SIMULATION_PROFILE.simulationFromSerialized(v9);
    expect(migrated.protectedImportedSaveRaw()).toBe(v9);
    expect(migrated.drainAchievementEvents()).toEqual([]);
    expect(migrated.achievementSnapshot()?.rows.filter(({ status }) => status === "unavailable").length).toBeGreaterThan(0);
    expect(JSON.parse(MVP_V10_SIMULATION_PROFILE.serializeSimulation(migrated))).toMatchObject({ schemaVersion: 10 });
  });

  it("publishes completions only for a successful committed world command", () => {
    const simulation = MVP_V10_SIMULATION_PROFILE.createSimulation();
    expect(simulation.placeBuilding("building.belt", { x: 0, y: 0 }, 1).ok).toBe(false);
    expect(simulation.drainAchievementEvents()).toEqual([]);
    let target: { x: number; y: number } | null = null;
    for (let y = -49; y <= 49 && !target; y += 1) {
      for (let x = -49; x <= 49; x += 1) {
        if (simulation.checkBuildingPlacement("building.belt", { x, y }, 1).ok) {
          target = { x, y };
          break;
        }
      }
    }
    expect(target).not.toBeNull();
    expect(simulation.placeBuilding("building.belt", target!, 1).ok).toBe(true);
    expect(simulation.drainAchievementEvents().map(({ event }) => event.achievementId)).toEqual([
      "achievement.first.belt-placed",
      "achievement.logistics.belt-world-peak.1"
    ]);
    expect(simulation.achievementSnapshot()?.summary.completedTotal).toBe(2);
  });
});
