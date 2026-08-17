import { describe, expect, it, vi } from "vitest";
import {
  AUTOSAVE_INTERVAL_MS,
  AutosaveCoordinator
} from "../src/application/session/autosave-coordinator";

describe("AutosaveCoordinator", () => {
  it("keeps only one latest request while a write is in flight", async () => {
    const coordinator = new AutosaveCoordinator();
    const completions: (() => void)[] = [];
    const save = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          completions.push(resolve);
        })
    );

    coordinator.request(save);
    coordinator.request(save);
    coordinator.request(save);

    expect(save).toHaveBeenCalledTimes(1);
    completions.shift()?.();
    await vi.waitFor(() =>
      expect(save).toHaveBeenCalledTimes(2)
    );
    completions.shift()?.();
    await Promise.resolve();

    expect(save).toHaveBeenCalledTimes(2);
  });

  it("does not start a pending write after stop", async () => {
    const coordinator = new AutosaveCoordinator();
    let complete = () => {};
    const save = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          complete = resolve;
        })
    );

    coordinator.request(save);
    coordinator.request(save);
    coordinator.stop();
    complete();
    await Promise.resolve();

    expect(save).toHaveBeenCalledTimes(1);
  });

  it("uses a strict five-minute monotonic boundary", () => {
    const coordinator = new AutosaveCoordinator();

    expect(AUTOSAVE_INTERVAL_MS).toBe(300_000);
    expect(coordinator.shouldSave(299_999)).toBe(false);
    expect(coordinator.shouldSave(300_000)).toBe(true);
    expect(coordinator.shouldSave(299_000)).toBe(false);
    expect(coordinator.shouldSave(600_000)).toBe(true);
  });

  it("coalesces lifecycle saves and resets the periodic due time after settle", async () => {
    const coordinator = new AutosaveCoordinator();
    const completions: (() => void)[] = [];
    const save = vi.fn(
      () =>
        new Promise<void>((resolve) => {
          completions.push(resolve);
        })
    );
    const now = vi
      .spyOn(performance, "now")
      .mockReturnValue(300_000);

    expect(coordinator.shouldSave(300_000)).toBe(true);
    coordinator.request(save);
    coordinator.requestLifecycleSave(save);
    completions.shift()?.();
    await vi.waitFor(() => expect(save).toHaveBeenCalledTimes(2));
    completions.shift()?.();
    await Promise.resolve();

    expect(coordinator.shouldSave(300_001)).toBe(false);
    now.mockRestore();
  });
});
