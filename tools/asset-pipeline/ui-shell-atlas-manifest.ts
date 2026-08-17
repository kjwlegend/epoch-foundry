import path from "node:path";
import { UI_SHELL_ATLAS_PACKER_VERSION } from "./ui-shell-atlas-pack";
import { sha256 } from "./ui-shell-atlas-source";
import type {
  PackedUiShellAtlas,
  UiShellAtlasFrame,
  UiShellRaster,
  ValidatedUiShellSourceAsset,
  ValidatedUiShellSourceSet
} from "./ui-shell-atlas-types";

export const UI_SHELL_ATLAS_SET_ID = "atlas.ui.fullscreen-shell-v1";
export const UI_SHELL_ATLAS_VERSION = "1.0.0-candidate.1";

export interface UiShellEncodedAtlas {
  readonly packed: PackedUiShellAtlas;
  readonly file: string;
  readonly bytes: Buffer;
}

export function buildUiShellAtlasManifest(input: {
  readonly sourceSet: ValidatedUiShellSourceSet;
  readonly rendererVersion: string;
  readonly atlases: readonly UiShellEncodedAtlas[];
}): Record<string, unknown> {
  const atlasByDensity = new Map(
    input.atlases.map((atlas) => [atlas.packed.density, atlas])
  );
  const assets = input.sourceSet.assets.map((asset) =>
    buildAssetEntry(asset, input.sourceSet.sourceRoot, atlasByDensity)
  );
  return {
    schemaVersion: 1,
    assetSetId: UI_SHELL_ATLAS_SET_ID,
    version: UI_SHELL_ATLAS_VERSION,
    status: "static-candidate-u2",
    runtimeApproved: false,
    licenseRef: input.sourceSet.spec.licenseRef,
    source: {
      sourceSetId: input.sourceSet.spec.sourceSetId,
      sourceScale: input.sourceSet.spec.sourceScale,
      exportSpec: repoRelative(input.sourceSet.exportSpecPath),
      exportSpecSha256: input.sourceSet.exportSpecSha256,
      renderer: {
        kind: "chromium-svg",
        pinnedVersion: input.sourceSet.spec.sourceRenderer.testedVersion,
        actualVersion: input.rendererVersion,
        authority: "Chromium @4x SVG raster then high-quality downsample"
      },
      qaGate: {
        roundId: "r-ui-shell-source-v4-20260802",
        decision: "source-ready-u1",
        report: repoRelative(input.sourceSet.qaReportPath),
        reportSha256: input.sourceSet.qaReportSha256,
        decisions: repoRelative(input.sourceSet.qaDecisionsPath),
        decisionsSha256: input.sourceSet.qaDecisionsSha256
      }
    },
    encoding: {
      format: "png",
      fallbackReason:
        "PNG preserves exact nine-slice RGBA, explicit sRGB metadata, alpha cleanup, and byte-identical builds",
      colorSpace: "sRGB",
      colorSpaceChunk: "sRGB perceptual",
      alphaMode: "straight",
      transparentRgb: "zeroed-after-each-downsample",
      rotation: false,
      mipmaps: false,
      packer: {
        name: "fluxloom-fixed-id-shelf",
        version: UI_SHELL_ATLAS_PACKER_VERSION,
        sort: "asset-id-ascending"
      }
    },
    atlases: input.atlases.map(({ packed, file, bytes }) => ({
      density: packed.density,
      label: `${packed.density}x`,
      file: repoRelative(file),
      outputPixels: [packed.width, packed.height],
      padding: packed.padding,
      extrusion: packed.extrusion,
      rotation: false,
      frameCount: packed.frames.length,
      decodedGpuBytes: packed.width * packed.height * 4,
      downloadBytes: bytes.byteLength,
      sha256: sha256(bytes)
    })),
    assets
  };
}

function buildAssetEntry(
  asset: ValidatedUiShellSourceAsset,
  sourceRoot: string,
  atlases: ReadonlyMap<number, UiShellEncodedAtlas>
): Record<string, unknown> {
  const definition = asset.definition;
  const densityFrames = Object.fromEntries(
    ([1, 2] as const).map((density) => {
      const atlas = atlases.get(density);
      if (!atlas) throw new Error(`Missing ${density}x atlas`);
      const frame = requiredFrame(atlas.packed.frames, definition.assetId);
      return [
        `${density}x`,
        {
          atlasDensity: density,
          sourceRect: [frame.x, frame.y, frame.width, frame.height],
          slicePixels:
            definition.kind === "frame"
              ? scaleInsets(definition.slice, density)
              : undefined,
          safePaddingPixels:
            definition.kind === "frame"
              ? scaleInsets(definition.safePadding, density)
              : undefined
        }
      ];
    })
  );
  const policy =
    definition.kind === "frame"
      ? {
          centerMode: definition.centerMode,
          slice: definition.slice,
          safePadding: definition.safePadding,
          minimumSize: [definition.minimumWidth, definition.minimumHeight],
          maximumHeight: definition.maximumHeight,
          edgeAffinity: definition.edgeAffinity,
          mirrorForOppositeEdge: definition.mirrorForOppositeEdge
        }
      : {
          scalingPolicy: definition.scalingPolicy,
          coverageLimitPercent:
            definition.kind === "fill"
              ? definition.coverageLimitPercent
              : undefined
        };
  return {
    assetId: definition.assetId,
    kind: definition.kind,
    role: definition.role,
    logicalSize: [definition.logicalWidth, definition.logicalHeight],
    anchor: [0, 0],
    source: {
      file: repoRelative(path.join(sourceRoot, asset.source.file)),
      sha256: asset.source.sha256,
      sourcePixels: [asset.source.sourceWidth, asset.source.sourceHeight],
      sourceScale: 4
    },
    policy,
    densityFrames
  };
}

function requiredFrame(
  frames: readonly UiShellAtlasFrame[],
  assetId: string
): UiShellAtlasFrame {
  const frame = frames.find((candidate) => candidate.assetId === assetId);
  if (!frame) throw new Error(`Atlas is missing ${assetId}`);
  return frame;
}

function scaleInsets(
  value: { readonly top: number; readonly right: number; readonly bottom: number; readonly left: number },
  density: number
): Record<"top" | "right" | "bottom" | "left", number> {
  return {
    top: value.top * density,
    right: value.right * density,
    bottom: value.bottom * density,
    left: value.left * density
  };
}

function repoRelative(absolutePath: string): string {
  return path.relative(process.cwd(), absolutePath).split(path.sep).join("/");
}

export function buildUiShellAtlasReport(input: {
  readonly rendererVersion: string;
  readonly rasters: readonly UiShellRaster[];
  readonly atlases: readonly UiShellEncodedAtlas[];
}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    status: "static-candidate-u2",
    runtimeApproved: false,
    rendererVersion: input.rendererVersion,
    rasterCount: input.rasters.length,
    alphaClean: {
      policy: "all RGB channels are zero whenever alpha is zero",
      cleanedPixelsByAsset: input.rasters.map((raster) => ({
        assetId: raster.assetId,
        density: raster.density,
        cleanedPixels: raster.alphaZeroPixelsCleaned
      }))
    },
    atlases: input.atlases.map(({ packed, bytes }) => ({
      density: packed.density,
      outputPixels: [packed.width, packed.height],
      padding: packed.padding,
      extrusion: packed.extrusion,
      frameCount: packed.frames.length,
      decodedGpuBytes: packed.width * packed.height * 4,
      downloadBytes: bytes.byteLength,
      sha256: sha256(bytes)
    }))
  };
}
