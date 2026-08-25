import {
  InvalidSaveGameV12Error,
  UnsupportedNewerSaveGameV11Error,
  UnsupportedNewerSaveGameV12Error
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { GameSession } from "../src/application/session/game-session";
import {
  MVP_V12_SIMULATION_PROFILE
} from "../src/application/session/save-exchange";
import {
  decodeSaveOperationError
} from "../src/application/session/save-management-model";
import { TrackingSaveRepository } from "./support/tracking-save-repository";

describe("Web V12 protected recovery projection", () => {
  it.each([
    {
      label: "unknown era",
      expectedReason: "unreadable" as const,
      expectedEraId: null,
      mutate: (value: Record<string, unknown>) => {
        value.activeEraId = "era.unknown";
      }
    },
    {
      label: "skipped transition facts",
      expectedReason: "unreadable" as const,
      expectedEraId: "era.electric",
      mutate: (value: Record<string, unknown>) => {
        value.activeEraId = "era.electric";
        value.readyEraId = null;
      }
    },
    {
      label: "incompatible content tuple",
      expectedReason: "unreadable" as const,
      expectedEraId: "era.fireseed",
      mutate: (value: Record<string, unknown>) => {
        value.contentVersion = "content.incompatible-test";
      }
    },
    {
      label: "newer schema",
      expectedReason: "unsupported-newer" as const,
      expectedEraId: null,
      mutate: (value: Record<string, unknown>) => {
        value.schemaVersion = 13;
      }
    }
  ])(
    "protects $label bytes without attempting Web repair",
    async ({ expectedEraId, expectedReason, mutate }) => {
      const value = JSON.parse(validV12()) as Record<string, unknown>;
      mutate(value);
      const raw = ` \n${JSON.stringify(value)}\n `;
      const repository = new TrackingSaveRepository(raw);

      const loaded = await GameSession.loadFromRepository(
        repository,
        MVP_V12_SIMULATION_PROFILE
      );
      await loaded.session.refreshSlotFacts();

      expect(loaded.loadStatus).toBe(expectedReason);
      expect(loaded.session.saveManagement.protectedRecovery).toMatchObject({
        slotId: "slot.default",
        reason: expectedReason,
        byteLength: raw.length
      });
      expect(
        loaded.session.saveManagement.slotFacts?.["slot.default"]
          ?.civilizationEraId ?? null
      ).toBe(expectedEraId);
      expect(
        loaded.session.saveManagement.slotLoadable?.["slot.default"]
      ).toBe(false);
      await expect(loaded.session.exportProtectedSave()).resolves.toMatchObject({
        serialized: raw,
        filename: `Workshop-1.protected-${expectedReason}.json`
      });
      await expect(repository.readActive()).resolves.toBe(raw);
      expect(repository.writes).toEqual([]);
    }
  );

  it("classifies V11/V12 newer errors and V12 invalid data as display facts", () => {
    const raw = "{\"schemaVersion\":13}";
    expect(decodeSaveOperationError(
      new UnsupportedNewerSaveGameV11Error(12, raw)
    ).code).toBe("unsupported-newer");
    expect(decodeSaveOperationError(
      new UnsupportedNewerSaveGameV12Error(13, raw)
    ).code).toBe("unsupported-newer");
    expect(decodeSaveOperationError(
      new InvalidSaveGameV12Error("invalid", raw)
    ).code).toBe("unreadable");
  });
});

function validV12(): string {
  return MVP_V12_SIMULATION_PROFILE.serializeSimulation(
    MVP_V12_SIMULATION_PROFILE.createSimulation()
  );
}
