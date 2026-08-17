import { describe, expect, it } from "vitest";
import {
  V5_ACHIEVEMENT_COMPLETION_PUBLICATION_FRAME_DATA_SHA256,
  V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_SHA256,
  V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_URL,
  V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_SHA256,
  V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_URL,
  createV5AchievementCompletionRuntimePublication
} from "../vite-v5-runtime-publication";

describe("V5 achievement completion Runtime publication", () => {
  it("publishes the frozen handoff and only the manifest-selected Runtime frames", () => {
    const publication = createV5AchievementCompletionRuntimePublication();
    expect(publication.manifest.urlPath)
      .toBe(V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_URL);
    expect(publication.manifest.sha256)
      .toBe(V5_ACHIEVEMENT_COMPLETION_PUBLICATION_MANIFEST_SHA256);
    expect(publication.assets.map(({ urlPath }) => urlPath)).toEqual([
      "/assets/manifests/v5-achievement-completion-toast-v1.json",
      V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_URL,
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frame-data.json",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-frame-shell@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-frame-shell@2x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-badge-base@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-badge-base@2x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-mask-badge-accent@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-mask-badge-accent@2x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-completion-halo@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-completion-halo@2x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-completion-static@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-completion-static@2x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-mask-halo-accent@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-mask-halo-accent@2x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-mask-rail-accent@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-mask-rail-accent@2x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-completion-mote@1x.png",
      "/assets/generated/atlases/atlas.ui.v5-achievement-completion-toast-v1/frames/ui-achievement-toast-completion-mote@2x.png"
    ]);
    expect(publication.assets[1]?.sha256)
      .toBe(V5_ACHIEVEMENT_COMPLETION_PUBLICATION_HANDOFF_SHA256);
    expect(publication.assets[2]?.sha256)
      .toBe(V5_ACHIEVEMENT_COMPLETION_PUBLICATION_FRAME_DATA_SHA256);
  });
});
