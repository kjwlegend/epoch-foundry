import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5FireseedLightingEffectsPublication,
  V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_SHA256
} from "../vite-v5-runtime-publication";

describe("V5 Fireseed lighting effects publication", () => {
  it("publishes only manifest, frame data and the two density atlases", () => {
    const publication = createV5FireseedLightingEffectsPublication();
    expect(publication.manifest.sha256)
      .toBe(V5_FIRESEED_LIGHTING_EFFECTS_PUBLICATION_MANIFEST_SHA256);
    expect(publication.assets).toHaveLength(4);
    expect(publication.assets.filter(({ contentType }) => contentType === "image/png"))
      .toHaveLength(2);
    for (const asset of publication.assets) {
      expect(createHash("sha256").update(asset.bytes).digest("hex")).toBe(asset.sha256);
      expect(asset.filePath).not.toMatch(/\/private\/tmp|\/var\/folders/);
    }
  });
});
