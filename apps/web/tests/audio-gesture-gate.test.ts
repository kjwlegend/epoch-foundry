import { describe, expect, it, vi } from "vitest";
import {
  listenForFirstAudioGesture
} from "../src/presentation/audio/audio-gesture-gate";

describe("audio gesture gate", () => {
  it.each(["pointerdown", "keydown"] as const)(
    "unlocks synchronously on the first trusted %s path only",
    (eventType) => {
      const target = new EventTarget();
      const unlock = vi.fn();
      const stop = listenForFirstAudioGesture(
        target,
        unlock
      );

      target.dispatchEvent(new Event(eventType));
      target.dispatchEvent(new Event(eventType));
      target.dispatchEvent(
        new Event(
          eventType === "pointerdown"
            ? "keydown"
            : "pointerdown"
        )
      );
      stop();

      expect(unlock).toHaveBeenCalledOnce();
    }
  );

  it("can detach before a gesture without unlocking", () => {
    const target = new EventTarget();
    const unlock = vi.fn();
    const stop = listenForFirstAudioGesture(target, unlock);

    stop();
    target.dispatchEvent(new Event("pointerdown"));
    target.dispatchEvent(new Event("keydown"));

    expect(unlock).not.toHaveBeenCalled();
  });
});
