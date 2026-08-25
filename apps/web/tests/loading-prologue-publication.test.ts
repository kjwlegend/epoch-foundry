import { readFile } from "node:fs/promises";
import { describe, expect, it, vi } from "vitest";
import {
  fetchLoadingProloguePublication,
  LOADING_PROLOGUE_CARD_COUNT,
  LOADING_PROLOGUE_FAMILY_ID,
  LOADING_PROLOGUE_MANIFEST_URL,
  preloadLoadingPrologueImages
} from "../src/application/loading/loading-prologue-publication";

const MANIFEST = new URL(
  "../../../assets/manifests/v5-loading-prologue-severance-comic-v1.json",
  import.meta.url
);

describe("loading prologue publication", () => {
  it("binds clean runtime plates and fixed order for localized DOM narration", async () => {
    const serialized = await readFile(MANIFEST, "utf8");
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      expect(String(url)).toBe(LOADING_PROLOGUE_MANIFEST_URL);
      return new Response(serialized, { status: 200 });
    }) as typeof fetch;
    const publication = await fetchLoadingProloguePublication({
      locale: "zh-CN",
      signal: new AbortController().signal,
      fetcher
    });

    expect(publication.familyId).toBe(LOADING_PROLOGUE_FAMILY_ID);
    expect(publication.cards).toHaveLength(LOADING_PROLOGUE_CARD_COUNT);
    expect(publication.cards.map(({ cardId }) => cardId)).toEqual([
      "P01", "P02", "P03", "P04", "P05", "P06", "P07", "P08"
    ]);
    expect(publication.cards[0]?.imageAssetId).toBe(
      "asset.ui.loading-prologue.severance-comic.p01.clean"
    );
    expect(publication.cards[0]?.titleKey).toBe(
      "ui.loadingPrologue.severance.p01.title"
    );
  });

  it("uses clean plates outside zh-CN and reports real image task counts", async () => {
    const serialized = await readFile(MANIFEST, "utf8");
    const publication = await fetchLoadingProloguePublication({
      locale: "en",
      signal: new AbortController().signal,
      fetcher: (async () => new Response(serialized)) as typeof fetch
    });
    const loaded: string[] = [];
    const progress: Array<{ completed: number; total: number }> = [];
    await preloadLoadingPrologueImages({
      publication,
      signal: new AbortController().signal,
      imageLoader: async (url) => { loaded.push(url); },
      onProgress: ({ completed, total }) => {
        progress.push({ completed, total });
      }
    });

    expect(publication.cards[0]?.imageAssetId).toBe(
      "asset.ui.loading-prologue.severance-comic.p01.clean"
    );
    expect(loaded).toHaveLength(8);
    expect(progress[0]).toEqual({ completed: 0, total: 8 });
    expect(progress.at(-1)).toEqual({ completed: 8, total: 8 });
  });

  it("fails closed when publication flags are not consumable", async () => {
    const serialized = await readFile(MANIFEST, "utf8");
    const manifest = JSON.parse(serialized) as Record<string, unknown>;
    manifest.runtimePublication = false;
    await expect(fetchLoadingProloguePublication({
      locale: "zh-CN",
      signal: new AbortController().signal,
      fetcher: (async () => new Response(JSON.stringify(manifest))) as typeof fetch
    })).rejects.toThrow("publication contract mismatch");
  });
});
