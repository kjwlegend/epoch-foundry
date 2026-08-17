import { describe, expect, it } from "vitest";
import {
  createV5HeadquartersInputGateRuntimePublication,
  V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_FRAME_DATA_SHA256,
  V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_SHA256,
  V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("V5 headquarters input gate publication", () => {
  it("publishes only the pinned manifest, frame data, and two body atlases", () => {
    const publication = createV5HeadquartersInputGateRuntimePublication();
    expect(publication.manifest.urlPath).toBe(
      V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_URL
    );
    expect(publication.manifest.sha256).toBe(
      V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_MANIFEST_SHA256
    );
    expect(publication.assets).toHaveLength(4);
    expect(publication.assets.map(({ urlPath }) => urlPath)).toEqual([
      "/assets/manifests/v5-hq-material-input-gate-v1.json",
      "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/frame-data.json",
      "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@1x.png",
      "/assets/generated/atlases/atlas.sprite.v5-hq-material-input-gate-v1/body@2x.png"
    ]);
    expect(publication.assets[1]?.sha256).toBe(
      V5_HEADQUARTERS_INPUT_GATE_PUBLICATION_FRAME_DATA_SHA256
    );
    expect(publication.assets.slice(2).map(({ sha256 }) => sha256)).toEqual([
      "4b4dd273ba565ca87fcbf1dfe23d57cf09188d047ffc0b0f84e6c7b73f5d6602",
      "add4a65e2a490ee3a88b61562b5f7b8fa17f84693f2936d0807fa444986c13c6"
    ]);
  });
});
