import { describe, expect, it, vi } from "vitest";
import {
  consumePlayEntryIntent,
  readPlayEntryIntent
} from "../src/bootstrap/play-entry-intent";

describe("/play entry intent", () => {
  it("accepts new and continue intents only on the playable route", () => {
    expect(
      readPlayEntryIntent({
        pathname: "/play",
        search: "?ref=campaign&intent=new",
        hash: "#start"
      })
    ).toEqual({ kind: "new" });
    expect(
      readPlayEntryIntent({
        pathname: "/",
        search: "?intent=new"
      })
    ).toBeNull();
    expect(
      readPlayEntryIntent({
        pathname: "/play",
        search: "?intent=continue"
      })
    ).toEqual({ kind: "continue" });
    expect(
      readPlayEntryIntent({
        pathname: "/play",
        search: "?intent=manage"
      })
    ).toBeNull();
  });

  it("removes only intent, preserves query/hash, and consumes once", () => {
    const replaceState = vi.fn();
    const location = {
      pathname: "/play",
      search: "?ref=campaign&intent=new&focus=world",
      hash: "#save"
    };
    const history = { state: { marker: 1 }, replaceState };

    expect(consumePlayEntryIntent(location, history)).toBe(true);
    expect(replaceState).toHaveBeenCalledWith(
      { marker: 1 },
      "",
      "/play?ref=campaign&focus=world#save"
    );
    expect(
      consumePlayEntryIntent(
        {
          ...location,
          search: "?ref=campaign&focus=world"
        },
        history
      )
    ).toBe(false);
    expect(replaceState).toHaveBeenCalledTimes(1);
  });
});
