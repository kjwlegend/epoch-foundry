import { chromium } from "@playwright/test";
import path from "node:path";
import { readMachineExportSpec } from "./machine-candidate-spec";
import { renderMachineAssets } from "./render-machine-assets";
import { renderMachineAtlas } from "./render-machine-atlas";
import { renderMachineContactSheet } from "./render-machine-contact-sheet";
import { renderMachineEdgeSheet } from "./render-machine-edge-sheet";
import { writeMachineCandidateSet } from "./write-machine-candidate-set";

export async function buildMachineCandidateSet(input: {
  readonly sourceRoot: string;
  readonly generatedRoot: string;
}): Promise<{
  readonly outputRoot: string;
  readonly assetCount: number;
  readonly sourceSha256: string;
  readonly contactSheetPath: string;
}> {
  const outputRoot = path.join(
    input.generatedRoot,
    "runtime-candidate"
  );
  const temporaryRoot = path.join(
    input.generatedRoot,
    `.runtime-candidate.tmp-${process.pid}`
  );
  const backupRoot = path.join(
    input.generatedRoot,
    ".runtime-candidate.previous"
  );
  const { spec, sourcePath, sourceBytes } =
    await readMachineExportSpec(input.sourceRoot);
  const sourceDataUrl =
    `data:image/png;base64,${sourceBytes.toString("base64")}`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    const assets = await renderMachineAssets(
      page,
      sourceDataUrl,
      spec
    );
    const atlas = await renderMachineAtlas(page, assets);
    const contactSheetBase64 = await renderMachineContactSheet(
      page,
      assets
    );
    const edgeSheetBase64 = await renderMachineEdgeSheet(
      page,
      assets
    );
    const written = await writeMachineCandidateSet({
      temporaryRoot,
      outputRoot,
      backupRoot,
      sourcePath,
      sourceBytes,
      assets,
      atlas,
      contactSheetBase64,
      edgeSheetBase64
    });
    return {
      outputRoot,
      assetCount: assets.length,
      sourceSha256: written.sourceSha256,
      contactSheetPath: written.contactSheetPath
    };
  } finally {
    await browser.close();
  }
}
