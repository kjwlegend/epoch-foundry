import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_FILL_SOURCES,
  UI_SHELL_FRAME_SOURCES,
  UI_SHELL_ORNAMENT_SOURCES,
  UI_SHELL_SOURCE_SCALE,
  toSourcePixels
} from "./ui-shell-source-spec";
import {
  renderUiShellFillSvg,
  renderUiShellFrameSvg,
  renderUiShellOrnamentSvg
} from "./ui-shell-source-svg";

const sourceRoot = path.resolve("assets/source/ui/fullscreen-shell-v1");
const framesRoot = path.join(sourceRoot, "frames");
const fillsRoot = path.join(sourceRoot, "fills");
const ornamentsRoot = path.join(sourceRoot, "ornaments");

const sha256 = (value: string): string =>
  createHash("sha256").update(value).digest("hex");

await mkdir(framesRoot, { recursive: true });
await mkdir(fillsRoot, { recursive: true });
await mkdir(ornamentsRoot, { recursive: true });

const files: Array<{
  assetId: string;
  file: string;
  sha256: string;
  sourceWidth: number;
  sourceHeight: number;
}> = [];

for (const frame of UI_SHELL_FRAME_SOURCES) {
  const svg = renderUiShellFrameSvg(frame);
  const relativeFile = path.join("frames", `${frame.fileStem}.svg`);
  await writeFile(path.join(sourceRoot, relativeFile), svg, "utf8");
  files.push({
    assetId: frame.assetId,
    file: relativeFile,
    sha256: sha256(svg),
    sourceWidth: toSourcePixels(frame.logicalWidth),
    sourceHeight: toSourcePixels(frame.logicalHeight)
  });
}

for (const fill of UI_SHELL_FILL_SOURCES) {
  const svg = renderUiShellFillSvg(fill);
  const relativeFile = path.join("fills", `${fill.fileStem}.svg`);
  await writeFile(path.join(sourceRoot, relativeFile), svg, "utf8");
  files.push({
    assetId: fill.assetId,
    file: relativeFile,
    sha256: sha256(svg),
    sourceWidth: toSourcePixels(fill.logicalWidth),
    sourceHeight: toSourcePixels(fill.logicalHeight)
  });
}

for (const ornament of UI_SHELL_ORNAMENT_SOURCES) {
  const svg = renderUiShellOrnamentSvg(ornament);
  const relativeFile = path.join("ornaments", `${ornament.fileStem}.svg`);
  await writeFile(path.join(sourceRoot, relativeFile), svg, "utf8");
  files.push({
    assetId: ornament.assetId,
    file: relativeFile,
    sha256: sha256(svg),
    sourceWidth: toSourcePixels(ornament.logicalWidth),
    sourceHeight: toSourcePixels(ornament.logicalHeight)
  });
}

const exportSpec = {
  schemaVersion: 1,
  sourceSetId: "source.ui.fullscreen-shell-v1",
  sourceScale: UI_SHELL_SOURCE_SCALE,
  colorSpace: "sRGB",
  alphaMode: "straight",
  sourceRenderer: {
    kind: "chromium-svg",
    testedVersion: "149.0.7827.55",
    fallbackPolicy: "cross-validated-resvg-only",
    rejectedRenderer: "ImageMagick internal SVG"
  },
  alphaCleanRequiredAfterRasterization: true,
  runtimeApproved: false,
  licenseRef: "license.internal-fullscreen-ui-shell-v1",
  frames: UI_SHELL_FRAME_SOURCES,
  fills: UI_SHELL_FILL_SOURCES,
  ornaments: UI_SHELL_ORNAMENT_SOURCES,
  sourceFiles: files.sort((left, right) =>
    left.assetId.localeCompare(right.assetId)
  )
};
await writeFile(
  path.join(sourceRoot, "export-spec.json"),
  `${JSON.stringify(exportSpec, null, 2)}\n`,
  "utf8"
);

console.log(
  JSON.stringify(
    {
      sourceRoot,
      assetCount: files.length,
      runtimeApproved: false
    },
    null,
    2
  )
);
