import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5LoadingPrologueRuntimePublication,
  V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_SHA256,
  V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_URL,
  V5_LOADING_PROLOGUE_PUBLICATION_ROOT
} from "../vite-v5-runtime-publication";

interface PrologueCard {
  readonly cardId: string;
  readonly order: number;
  readonly cleanAssetId: string;
  readonly cleanPath: string;
  readonly cleanSha256: string;
  readonly zhAssetId: string;
  readonly zhPath: string;
  readonly zhSha256: string;
}

describe("V5 loading prologue publication", () => {
  it("publishes the pinned manifest and exact eight clean/zh-CN card pairs", () => {
    const publication = createV5LoadingPrologueRuntimePublication();
    const manifest = JSON.parse(
      publication.manifest.bytes.toString("utf8")
    ) as {
      readonly cards: readonly PrologueCard[];
      readonly integrationStatus: string;
      readonly runtimeIntegration: boolean;
      readonly status: string;
    };

    expect(publication.manifest.urlPath)
      .toBe(V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_URL);
    expect(publication.manifest.sha256)
      .toBe(V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_SHA256);
    expect(manifest.integrationStatus)
      .toBe("runtime-integrated-same-revision-qa-pass");
    expect(manifest.status).toBe("runtime-integrated-same-revision-qa-pass");
    expect(manifest.runtimeIntegration).toBe(true);
    expect(publication.assets).toHaveLength(17);
    expect(new Set(publication.assets.map(({ urlPath }) => urlPath)).size).toBe(17);
    expect(publication.assets.map(({ urlPath }) => urlPath)).toEqual([
      V5_LOADING_PROLOGUE_PUBLICATION_MANIFEST_URL,
      ...manifest.cards.flatMap(({ cleanPath, zhPath }) => [
        `/${cleanPath}`,
        `/${zhPath}`
      ])
    ]);

    const stableIds = manifest.cards.flatMap(
      ({ cleanAssetId, zhAssetId }) => [cleanAssetId, zhAssetId]
    );
    expect(stableIds).toEqual(
      Array.from({ length: 8 }, (_, index) => {
        const number = String(index + 1).padStart(2, "0");
        const prefix = `asset.ui.loading-prologue.severance-comic.p${number}`;
        return [`${prefix}.clean`, `${prefix}.zh-cn`];
      }).flat()
    );
    expect(new Set(stableIds).size).toBe(16);
    expect(manifest.cards.map(({ cardId }) => cardId)).toEqual([
      "P01",
      "P02",
      "P03",
      "P04",
      "P05",
      "P06",
      "P07",
      "P08"
    ]);
    expect(manifest.cards.map(({ order }) => order)).toEqual([
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8
    ]);

    const imageAssets = publication.assets.slice(1);
    const manifestHashes = manifest.cards.flatMap(
      ({ cleanSha256, zhSha256 }) => [cleanSha256, zhSha256]
    );
    expect(imageAssets.map(({ sha256 }) => sha256)).toEqual(manifestHashes);
    expect(
      imageAssets.every(
        (asset) =>
          asset.urlPath.startsWith(`/${V5_LOADING_PROLOGUE_PUBLICATION_ROOT}/`) &&
          asset.contentType === "image/png" &&
          createHash("sha256").update(asset.bytes).digest("hex") === asset.sha256
      )
    ).toBe(true);
  });
});
