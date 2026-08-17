const AUDIO_UNLOCK_EVENTS = [
  "pointerdown",
  "keydown"
] as const;
const CAPTURE_OPTIONS = { capture: true } as const;

export function listenForFirstAudioGesture(
  target: EventTarget,
  unlock: () => void
): () => void {
  let listening = true;
  const stop = (): void => {
    if (!listening) return;
    listening = false;
    for (const eventType of AUDIO_UNLOCK_EVENTS) {
      target.removeEventListener(
        eventType,
        handle,
        CAPTURE_OPTIONS
      );
    }
  };
  const handle = (): void => {
    stop();
    unlock();
  };
  for (const eventType of AUDIO_UNLOCK_EVENTS) {
    target.addEventListener(
      eventType,
      handle,
      CAPTURE_OPTIONS
    );
  }
  return stop;
}
