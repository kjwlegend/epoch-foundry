import { CURRENT_ERA_PRESENTATION_REGISTRY_V1 } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import {
  createV5CurrentPlayerVisualsPublication
} from "../vite-v5-runtime-publication";

describe("headquarters presentation Vite publication seam", () => {
  it("publishes every exact contract evidence file at the frozen hash", () => {
    const publication = createV5CurrentPlayerVisualsPublication();
    const published = new Map([
      [publication.registry.urlPath.slice(1), publication.registry.sha256],
      ...publication.assets.map(({ urlPath, sha256 }) => [
        urlPath.slice(1),
        sha256
      ] as const)
    ]);

    for (const entry of CURRENT_ERA_PRESENTATION_REGISTRY_V1.entries) {
      expect(published.get(entry.auditedBuildingFamily.manifest.path))
        .toBe(entry.auditedBuildingFamily.manifest.sha256);
      if (entry.availability === "unavailable") continue;
      const headquarters = entry.headquarters;
      for (const evidence of [
        headquarters.manifest,
        headquarters.frameData,
        headquarters.currentPlayerRegistry.manifest,
        ...headquarters.frames.flatMap(({ densityFrames }) => [
          densityFrames["1x"],
          densityFrames["2x"]
        ])
      ]) {
        expect(published.get(evidence.path), evidence.path).toBe(evidence.sha256);
      }
    }
  });
});
