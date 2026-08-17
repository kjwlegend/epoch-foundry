import type { PackedFrame, PackedGrayAtlas, PackedRgbAtlas } from "./model";
import { BUILD_CONSTANTS } from "./source-config";

export function createAtlasManifest(
  materials1x: PackedRgbAtlas,
  materials2x: PackedRgbAtlas,
  masks1x: PackedGrayAtlas,
  masks2x: PackedGrayAtlas,
  hashes: Readonly<Record<string, string>>
): object {
  const descriptor = (
    id: string,
    file: string,
    atlas: PackedRgbAtlas | PackedGrayAtlas,
    colorSpace: "sRGB" | "linear-coverage"
  ) => ({
    id,
    file,
    fileSha256: hashes[file],
    format: "PNG",
    density: atlas.density,
    dimensions: [atlas.width, atlas.height],
    channels: atlas.channels,
    colorSpace,
    alphaMode: "none-opaque",
    padding: atlas.padding,
    extrusion: atlas.extrusion,
    frameCount: atlas.frames.length,
    packerVersion: BUILD_CONSTANTS.packerVersion
  });
  return {
    schemaVersion: 1,
    assetSetId: BUILD_CONSTANTS.candidateId,
    candidate: true,
    runtimeApproved: false,
    atlasApproved: false,
    humanApproved: false,
    aaaCertified: false,
    materialFormatDecision: "deterministic PNG staging fallback; lossless WebP deferred",
    atlases: [
      descriptor("atlas.world-surface-materials-v1@1x", "world-surface-materials@1x.png", materials1x, "sRGB"),
      descriptor("atlas.world-surface-materials-v1@2x", "world-surface-materials@2x.png", materials2x, "sRGB"),
      descriptor("atlas.world-surface-masks-v1@1x", "world-surface-masks@1x.png", masks1x, "linear-coverage"),
      descriptor("atlas.world-surface-masks-v1@2x", "world-surface-masks@2x.png", masks2x, "linear-coverage")
    ]
  };
}

export function createFrameManifest(
  materials1x: PackedRgbAtlas,
  materials2x: PackedRgbAtlas,
  masks1x: PackedGrayAtlas,
  masks2x: PackedGrayAtlas
): object {
  const all1 = [...materials1x.frames, ...masks1x.frames];
  const all2 = [...materials2x.frames, ...masks2x.frames];
  const frames = [...all1]
    .sort((a, b) => a.assetId.localeCompare(b.assetId))
    .map((frame) => {
      const high = requiredFrame(all2, frame.assetId);
      const family = frame.kind.startsWith("material") ? "materials" : "masks";
      return {
        assetId: frame.assetId,
        kind: frame.kind,
        source: frame.source,
        anchor: frame.anchor,
        extrusionMode: frame.extrusionMode,
        densities: {
          "1": densityFrame(frame, family, 1),
          "2": densityFrame(high, family, 2)
        }
      };
    });
  return {
    schemaVersion: 1,
    candidateId: BUILD_CONSTANTS.candidateId,
    candidate: true,
    runtimeApproved: false,
    atlasApproved: false,
    materialFrameCount: 102,
    transitionMaskFrameCount: 64,
    edgeWarpFrameCount: 2,
    caseBitOrder: BUILD_CONSTANTS.caseBitOrder,
    frames
  };
}

function densityFrame(frame: PackedFrame, family: string, density: 1 | 2): object {
  return {
    atlasId: `atlas.world-surface-${family}-v1@${density}x`,
    atlasFile: `world-surface-${family}@${density}x.png`,
    sourceRect: frame.sourceRect,
    outerRect: frame.outerRect,
    logicalSize: frame.logicalSize,
    pixelSha256: frame.pixelSha256
  };
}

function requiredFrame(frames: readonly PackedFrame[], assetId: string): PackedFrame {
  const frame = frames.find((candidate) => candidate.assetId === assetId);
  if (!frame) throw new Error(`Missing frame ${assetId}`);
  return frame;
}
