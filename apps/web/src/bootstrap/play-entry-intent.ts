/**
 * One-time commands sent from the public shell to the playable `/play` entry.
 * The playable entry owns all save/session effects; this module only parses
 * and commits the URL intent after the runtime reports success.
 */
export type PlayEntryIntent = {
  readonly kind: "new" | "continue";
};

export const NEW_PLAY_SLOT_NAME = "New Workshop";

export interface PlayEntryLocation {
  readonly pathname?: string;
  readonly search?: string;
  readonly hash?: string;
}

export interface PlayEntryHistory {
  readonly state?: unknown;
  replaceState(data: unknown, unused: string, url?: string | URL | null): void;
}

export function readPlayEntryIntent(
  location: PlayEntryLocation = currentLocation()
): PlayEntryIntent | null {
  if (location.pathname && location.pathname !== "/play") {
    return null;
  }
  const params = new URLSearchParams(location.search ?? "");
  const intent = params.get("intent");
  return intent === "new" || intent === "continue"
    ? { kind: intent }
    : null;
}

/**
 * Remove only the consumed intent, leaving campaign/query state and hash
 * anchors untouched. Calling this again after the first successful consume is
 * a no-op because the intent is no longer present.
 */
export function consumePlayEntryIntent(
  location: PlayEntryLocation = currentLocation(),
  history: PlayEntryHistory = currentHistory()
): boolean {
  if (!readPlayEntryIntent(location)) return false;

  const params = new URLSearchParams(location.search ?? "");
  params.delete("intent");
  const query = params.toString();
  const pathname = location.pathname ?? "/play";
  const url = `${pathname}${query ? `?${query}` : ""}${location.hash ?? ""}`;
  history.replaceState(history.state ?? null, "", url);
  return true;
}

function currentLocation(): PlayEntryLocation {
  if (typeof window === "undefined") return { pathname: "/play" };
  return window.location;
}

function currentHistory(): PlayEntryHistory {
  if (typeof window === "undefined") {
    return {
      replaceState: () => undefined
    };
  }
  return window.history;
}
