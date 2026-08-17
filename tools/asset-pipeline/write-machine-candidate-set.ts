import { createHash } from "node:crypto";
import {
  mkdir,
  rename,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import type {
  RenderedMachineAsset,
  RenderedMachineAtlas
} from "./machine-candidate-types";

export async function writeMachineCandidateSet(input: {
  readonly temporaryRoot: string;
  readonly outputRoot: string;
  readonly backupRoot: string;
  readonly sourcePath: string;
  readonly sourceBytes: Buffer;
  readonly assets: readonly RenderedMachineAsset[];
  readonly atlas: RenderedMachineAtlas;
  readonly contactSheetBase64: string;
  readonly edgeSheetBase64: string;
}): Promise<{
  readonly sourceSha256: string;
  readonly contactSheetPath: string;
}> {
  await rm(input.temporaryRoot, { recursive: true, force: true });
  await mkdir(input.temporaryRoot, { recursive: true });
  const manifestAssets = [];
  for (const asset of input.assets) {
    const filename = `${asset.id}.png`;
    const bytes = Buffer.from(asset.pngBase64, "base64");
    await writeFile(path.join(input.temporaryRoot, filename), bytes);
    manifestAssets.push({
      id: asset.id,
      file: filename,
      logicalSize: asset.logicalSize,
      outputPixels: asset.outputPixels,
      anchor: asset.anchor,
      sourceBounds: asset.sourceBounds,
      sha256: sha256(bytes)
    });
  }
  const contactSheetBytes = Buffer.from(
    input.contactSheetBase64,
    "base64"
  );
  const atlasFilename = "machine-candidate-atlas.png";
  const atlasBytes = Buffer.from(
    input.atlas.pngBase64,
    "base64"
  );
  await writeFile(
    path.join(input.temporaryRoot, atlasFilename),
    atlasBytes
  );
  await writeFile(
    path.join(input.temporaryRoot, "contact-sheet.png"),
    contactSheetBytes
  );
  const sourceSha256 = sha256(input.sourceBytes);
  const edgeSheetBytes = Buffer.from(
    input.edgeSheetBase64,
    "base64"
  );
  await writeFile(
    path.join(input.temporaryRoot, "edge-check-sheet.png"),
    edgeSheetBytes
  );
  await writeFile(
    path.join(input.temporaryRoot, "manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        status: "candidate",
        source: path.relative(process.cwd(), input.sourcePath),
        sourceSha256,
        chromaKey: "#ff00ff",
        edgeRule:
          "opaque when not near magenta; key and fringe pixels decontaminated",
        contactSheet: {
          file: "contact-sheet.png",
          sha256: sha256(contactSheetBytes),
          scales: [0.5, 1, 1.8]
        },
        edgeCheck: {
          file: "edge-check-sheet.png",
          sha256: sha256(edgeSheetBytes),
          backgrounds: ["checker", "light", "dark"]
        },
        atlas: {
          file: atlasFilename,
          sha256: sha256(atlasBytes),
          outputPixels: input.atlas.outputPixels,
          padding: input.atlas.padding,
          edgeSafety: input.atlas.edgeSafety,
          frames: input.atlas.frames
        },
        assets: manifestAssets
      },
      null,
      2
    )}\n`
  );
  await replaceDirectory(
    input.temporaryRoot,
    input.outputRoot,
    input.backupRoot
  );
  return {
    sourceSha256,
    contactSheetPath: path.join(
      input.outputRoot,
      "contact-sheet.png"
    )
  };
}

async function replaceDirectory(
  temporary: string,
  target: string,
  backup: string
): Promise<void> {
  await rm(backup, { recursive: true, force: true });
  const targetExists = await stat(target)
    .then(() => true)
    .catch(() => false);
  if (targetExists) await rename(target, backup);
  try {
    await rename(temporary, target);
    await rm(backup, { recursive: true, force: true });
  } catch (error) {
    if (targetExists) await rename(backup, target);
    throw error;
  }
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}
