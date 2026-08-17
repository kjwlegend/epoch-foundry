import { chromium } from "@playwright/test";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { buildUiShellAtlasManifest, buildUiShellAtlasReport } from "./ui-shell-atlas-manifest";
import { packUiShellAtlas } from "./ui-shell-atlas-pack";
import { encodeSrgbStraightAlphaPng } from "./ui-shell-atlas-png";
import { readValidatedUiShellSourceSet } from "./ui-shell-atlas-source";
import type {
  UiShellAtlasBuildResult,
  UiShellDensity
} from "./ui-shell-atlas-types";
import { renderUiShellAtlasRasters } from "./render-ui-shell-atlas-assets";
import { writeUiShellAtlasOutput } from "./write-ui-shell-atlas-output";

export const DEFAULT_UI_SHELL_ATLAS_ROOT = path.resolve(
  "assets/generated/atlases/fullscreen-ui-shell-v1"
);
export const DEFAULT_UI_SHELL_MANIFEST_PATH = path.resolve(
  "assets/manifests/fullscreen-ui-shell-v1.json"
);

export async function buildUiShellAtlas(input: {
  readonly sourceRoot?: string;
  readonly qaRoot?: string;
  readonly outputRoot?: string;
  readonly manifestPath?: string;
} = {}): Promise<UiShellAtlasBuildResult> {
  const sourceSet = await readValidatedUiShellSourceSet(input);
  const outputRoot = path.resolve(input.outputRoot ?? DEFAULT_UI_SHELL_ATLAS_ROOT);
  const manifestPath = path.resolve(
    input.manifestPath ?? DEFAULT_UI_SHELL_MANIFEST_PATH
  );
  const browser = await chromium.launch();
  let rendererVersion = "";
  let rasters;
  try {
    rendererVersion = browser.version();
    if (rendererVersion !== sourceSet.spec.sourceRenderer.testedVersion) {
      throw new Error(
        `Chromium ${rendererVersion} does not match pinned ${sourceSet.spec.sourceRenderer.testedVersion}`
      );
    }
    const page = await browser.newPage();
    rasters = await renderUiShellAtlasRasters(page, sourceSet.assets);
  } finally {
    await browser.close();
  }
  const atlases = ([1, 2] as const).map((density: UiShellDensity) => {
    const packed = packUiShellAtlas(
      rasters.filter((raster) => raster.density === density),
      density
    );
    const bytes = encodeSrgbStraightAlphaPng(packed.width, packed.height, packed.rgba);
    return {
      packed,
      file: path.join(outputRoot, `fullscreen-ui-shell-v1@${density}x.png`),
      bytes
    };
  });
  enforceBudgets(atlases);
  const manifest = buildUiShellAtlasManifest({ sourceSet, rendererVersion, atlases });
  const report = buildUiShellAtlasReport({ rendererVersion, rasters, atlases });
  await writeUiShellAtlasOutput({ outputRoot, manifestPath, atlases, manifest, report });
  return {
    outputRoot,
    manifestPath,
    assetCount: sourceSet.assets.length,
    rendererVersion,
    atlasSha256: {
      "1x": manifestAtlasHash(manifest, 1),
      "2x": manifestAtlasHash(manifest, 2)
    }
  };
}

function enforceBudgets(
  atlases: readonly { readonly packed: { readonly density: number; readonly width: number; readonly height: number }; readonly bytes: Buffer }[]
): void {
  for (const atlas of atlases) {
    if (atlas.packed.width > 2048 || atlas.packed.height > 2048) {
      throw new Error("UI shell atlas exceeds 2048px");
    }
    const decodedLimit = atlas.packed.density === 1 ? 2 * 1024 * 1024 : 8 * 1024 * 1024;
    const downloadLimit = atlas.packed.density === 1 ? 0.8 * 1024 * 1024 : 2.5 * 1024 * 1024;
    if (atlas.packed.width * atlas.packed.height * 4 > decodedLimit) {
      throw new Error(`UI shell @${atlas.packed.density}x decoded budget exceeded`);
    }
    if (atlas.bytes.byteLength > downloadLimit) {
      throw new Error(`UI shell @${atlas.packed.density}x download budget exceeded`);
    }
  }
}

function manifestAtlasHash(manifest: Record<string, unknown>, density: number): string {
  const atlases = manifest.atlases as readonly Record<string, unknown>[];
  const entry = atlases.find((candidate) => candidate.density === density);
  if (!entry || typeof entry.sha256 !== "string") throw new Error("Manifest atlas hash missing");
  return entry.sha256;
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  const result = await buildUiShellAtlas();
  console.log(JSON.stringify({ ...result, runtimeApproved: false }, null, 2));
}
