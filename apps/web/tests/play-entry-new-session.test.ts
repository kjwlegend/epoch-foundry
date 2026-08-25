import { describe, expect, it, vi } from "vitest";
import {
  applyPlayEntryIntent,
  type PlayEntrySessionPort
} from "../src/application/game-runtime";
import { NEW_PLAY_SLOT_NAME } from "../src/bootstrap/play-entry-intent";

function fakeSession(available = true): {
  readonly session: PlayEntrySessionPort;
  readonly createSlot: ReturnType<typeof vi.fn>;
  readonly openLatestSlot: ReturnType<typeof vi.fn>;
} {
  const createSlot = vi.fn(async (_name: string) => undefined);
  const openLatestSlot = vi.fn(async () => undefined);
  return {
    session: {
      saveManagement: {
        available,
        operationPending: false,
        backend: available ? "local-storage" : null,
        activeSlotId: "slot.default",
        slots: [],
        protectedRecovery: null
      },
      createSlot,
      openLatestSlot
    } as PlayEntrySessionPort,
    createSlot,
    openLatestSlot
  };
}

describe("play intent=new session boundary", () => {
  it("creates one validated new slot for healthy or protected sessions", async () => {
    const healthy = fakeSession();
    await expect(
      applyPlayEntryIntent(healthy.session, { kind: "new" })
    ).resolves.toBe(true);
    expect(healthy.createSlot).toHaveBeenCalledOnce();
    expect(healthy.createSlot).toHaveBeenCalledWith(NEW_PLAY_SLOT_NAME);

    const protectedSession = fakeSession();
    await expect(
      applyPlayEntryIntent(protectedSession.session, { kind: "new" })
    ).resolves.toBe(true);
    expect(protectedSession.createSlot).toHaveBeenCalledOnce();
  });

  it("leaves temporary storage and non-new intents untouched", async () => {
    const unavailable = fakeSession(false);
    await expect(
      applyPlayEntryIntent(unavailable.session, { kind: "new" })
    ).resolves.toBe(false);
    expect(unavailable.createSlot).not.toHaveBeenCalled();

    const ordinary = fakeSession();
    await expect(
      applyPlayEntryIntent(ordinary.session, null)
    ).resolves.toBe(false);
    expect(ordinary.createSlot).not.toHaveBeenCalled();
  });

  it("continues the most recently saved local slot without creating one", async () => {
    const candidate = fakeSession();

    await expect(
      applyPlayEntryIntent(candidate.session, { kind: "continue" })
    ).resolves.toBe(true);

    expect(candidate.openLatestSlot).toHaveBeenCalledOnce();
    expect(candidate.createSlot).not.toHaveBeenCalled();
  });

  it("propagates create failure without publishing success", async () => {
    const candidate = fakeSession();
    candidate.createSlot.mockRejectedValueOnce(new Error("quota"));

    await expect(
      applyPlayEntryIntent(candidate.session, { kind: "new" })
    ).rejects.toThrow("quota");
  });
});
