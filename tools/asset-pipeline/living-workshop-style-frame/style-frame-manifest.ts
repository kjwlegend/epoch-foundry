import { createHash } from "node:crypto";
import {
  ART_BIBLE,
  PALETTE,
  PRODUCTION_BOUNDARY,
  REQUIRED_SCENE_ROLES,
  STYLE_FRAME_ID,
  STYLE_FRAME_LAYERS
} from "./style-frame-spec";

export type StyleFrameExport = {
  readonly file: string;
  readonly mimeType: "image/svg+xml" | "image/png";
  readonly width: number;
  readonly height: number;
  readonly bytes: Buffer;
};

export function sha256(bytes: string | Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function buildStyleFrameManifest(
  exports: readonly StyleFrameExport[],
  chromiumVersion: string
): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: STYLE_FRAME_ID,
    title: "Fluxloom Living Material Workshop — World-first Style Frame R1",
    generator: {
      kind: "deterministic-svg-plus-chromium-raster",
      id: "tool.fluxloom.living-workshop-style-frame-r1",
      chromiumVersion,
      deviceScaleFactor: 1,
      externalFilesRead: [],
      randomSources: [],
      wallClockInputs: []
    },
    productionBoundary: PRODUCTION_BOUNDARY,
    canvas: {
      main: { width: 3840, height: 2160, aspectRatio: "16:9" },
      contactSheet: { width: 4096, height: 3072 },
      colorSpace: "sRGB",
      alphaMode: "opaque",
      canonicalReviewScale: "1x"
    },
    artBible: ART_BIBLE,
    paletteRoles: Object.entries(PALETTE).map(([role, value]) => ({ role, value })),
    layers: STYLE_FRAME_LAYERS,
    coverage: {
      requiredSceneRoles: REQUIRED_SCENE_ROLES,
      terrains: [
        {
          id: "world.surface.neutral-loam.style-frame-r1",
          patternPeriod: [224, 224],
          claim: "repeatable vector bed in this candidate frame only"
        },
        {
          id: "world.surface.forest-rootmat.style-frame-r1",
          patternPeriod: [224, 224],
          claim: "repeatable vector bed in this candidate frame only"
        },
        {
          id: "world.surface.iron-shale.style-frame-r1",
          patternPeriod: [224, 224],
          claim: "repeatable vector bed in this candidate frame only"
        }
      ],
      boundaries: ["forest-to-loam", "iron-to-loam"],
      deposits: ["timber", "iron"],
      environmentProps: ["tree-clump", "stump", "grass", "faceted-boulder"],
      machines: ["timber-extractor", "iron-extractor", "material-processor", "delivery-core"],
      transport: ["straight", "rounded-90-degree-turn", "s-approach", "blocked-output"],
      resources: ["timber-log", "iron-facet"],
      states: ["active", "blocked-output", "selected", "invalid-placement"],
      interface: ["objective-tag", "contextual-status-plaque", "verb-tool-rack", "pause-dial"]
    },
    composition: {
      worldFirst: true,
      persistentResourceLedger: false,
      darkRectangleDashboard: false,
      intendedFirstFocus: "active material flow and blocked output",
      worldVisibleAreaTarget: ">= 78%",
      uiPurpose: "current objective and direct build verbs only"
    },
    provenance: {
      ownership: "Fluxloom original deterministic vector construction",
      upstreamPixels: false,
      externalAssetPixels: false,
      imageGenerationInputs: false,
      sourceFiles: [
        "tools/asset-pipeline/living-workshop-style-frame/style-frame-foundation.ts",
        "tools/asset-pipeline/living-workshop-style-frame/style-frame-world.ts",
        "tools/asset-pipeline/living-workshop-style-frame/style-frame-belts.ts",
        "tools/asset-pipeline/living-workshop-style-frame/style-frame-machines.ts",
        "tools/asset-pipeline/living-workshop-style-frame/style-frame-interface.ts"
      ]
    },
    exports: exports.map((entry) => ({
      file: entry.file,
      mimeType: entry.mimeType,
      width: entry.width,
      height: entry.height,
      byteLength: entry.bytes.byteLength,
      sha256: sha256(entry.bytes)
    })),
    limitations: [
      "The still frame communicates intended cadence but cannot prove belt movement, pause truth, interpolation, or temporal continuity.",
      "Terrain beds are repeatable vector patterns, not approved world-surface atlas frames; full seam, LOD, coordinate, and runtime gates remain open.",
      "Machine state families, directions, anchors, atlas padding, audio, reduced-motion behavior, performance, and browser runtime mapping are not produced here.",
      "Typography uses host fonts and is evidence-only; a production font and localization fit audit remain open.",
      "No user review, source-blind comparison, human comprehension test, runtime integration, or release approval is implied."
    ]
  };
}

export function buildHashLedger(
  files: readonly { readonly file: string; readonly bytes: Buffer }[]
): Record<string, unknown> {
  return {
    schemaVersion: 1,
    algorithm: "sha256",
    files: files
      .map((entry) => ({
        file: entry.file,
        byteLength: entry.bytes.byteLength,
        sha256: sha256(entry.bytes)
      }))
      .sort((left, right) => left.file.localeCompare(right.file))
  };
}
