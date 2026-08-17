import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync
} from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";
import { createAtlasManifest, createFrameManifest } from "./manifest";
import { createMemoryReport } from "./memory";
import type { PackedGrayAtlas, PackedRgbAtlas } from "./model";
import { packMasks, packMaterials } from "./pack";
import { createBleedSheet, createContactSheet } from "./qa";
import { encodeGrayPng, encodeRgbPng, sha256File } from "./raster";
import {
  loadGrayRasters,
  loadMaterialRasters,
  materialSourceSummary,
  validateSourceLedgers
} from "./source-loader";
import { BUILD_CONSTANTS, MATERIAL_SOURCES, OUTPUT_DIRECTORY } from "./source-config";

const repositoryRoot = process.cwd();
const output = resolve(repositoryRoot, OUTPUT_DIRECTORY);
const parent = dirname(output);
const staging = join(parent, `.${basename(output)}.staging-${process.pid}`);
const backup = join(parent, `.${basename(output)}.backup-${process.pid}`);

main();

function main(): void {
  assertRepositoryRoot();
  rmSync(staging, { recursive: true, force: true });
  rmSync(backup, { recursive: true, force: true });
  mkdirSync(join(staging, "qa"), { recursive: true });
  let backupInstalled = false;
  try {
    const sources = validateSourceLedgers(repositoryRoot);
    const material1 = loadMaterialRasters(repositoryRoot, 1, sources);
    const material2 = loadMaterialRasters(repositoryRoot, 2, sources);
    const gray1 = loadGrayRasters(repositoryRoot, 1, sources);
    const gray2 = loadGrayRasters(repositoryRoot, 2, sources);
    const materials1x = packMaterials(material1, 1);
    const materials2x = packMaterials(material2, 2);
    const masks1x = packMasks(gray1, 1);
    const masks2x = packMasks(gray2, 2);

    writeFile("world-surface-materials@1x.png", encodeRgbPng(atlasRgb(materials1x)));
    writeFile("world-surface-materials@2x.png", encodeRgbPng(atlasRgb(materials2x)));
    writeFile("world-surface-masks@1x.png", encodeGrayPng(atlasGray(masks1x)));
    writeFile("world-surface-masks@2x.png", encodeGrayPng(atlasGray(masks2x)));

    const contact = createContactSheet(material1, gray1);
    const bleed = createBleedSheet(materials1x, masks1x);
    writeFile("qa/contact-sheet.png", encodeRgbPng(contact.image));
    writeJson("qa/contact-sheet.json", contact.report);
    writeFile("qa/atlas-bleed-sheet.png", encodeRgbPng(bleed.image));
    writeJson("qa/bleed-report.json", bleed.report);

    const atlasFiles = [
      "world-surface-materials@1x.png",
      "world-surface-materials@2x.png",
      "world-surface-masks@1x.png",
      "world-surface-masks@2x.png"
    ] as const;
    const atlasHashes = Object.fromEntries(
      atlasFiles.map((file) => [file, sha256File(join(staging, file))])
    );
    const atlasBytes = Object.fromEntries(
      atlasFiles.map((file) => [file, statSync(join(staging, file)).size])
    );
    writeJson(
      "atlas-manifest.json",
      createAtlasManifest(materials1x, materials2x, masks1x, masks2x, atlasHashes)
    );
    writeJson(
      "frame-manifest.json",
      createFrameManifest(materials1x, materials2x, masks1x, masks2x)
    );
    writeJson("source-map.json", {
      schemaVersion: 1,
      candidateId: BUILD_CONSTANTS.candidateId,
      candidate: true,
      runtimeApproved: false,
      atlasApproved: false,
      materials: MATERIAL_SOURCES.map(materialSourceSummary),
      validatedSources: sources
    });
    writeJson(
      "qa/memory-report.json",
      createMemoryReport(materials1x, materials2x, masks1x, masks2x, atlasBytes)
    );
    writeJson("build-report.json", createBuildReport(materials1x, materials2x, masks1x, masks2x));
    writeFile("README.md", Buffer.from(readme(), "utf8"));

    const hashes = hashOutputFiles(staging);
    writeJson("hashes.json", {
      schemaVersion: 1,
      candidateId: BUILD_CONSTANTS.candidateId,
      runtimeApproved: false,
      atlasApproved: false,
      files: hashes,
      bundleSha256: bundleHash(hashes)
    });
    validateSourceLedgers(repositoryRoot);
    validateBundle(staging);

    mkdirSync(parent, { recursive: true });
    if (existsSync(output)) {
      renameSync(output, backup);
      backupInstalled = true;
    }
    renameSync(staging, output);
    if (backupInstalled) rmSync(backup, { recursive: true, force: true });
    process.stdout.write(
      `Built world-surface completion staging: 102 material frames, 64 masks, 2 warps; runtimeApproved=false\n`
    );
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    if (backupInstalled && !existsSync(output) && existsSync(backup)) renameSync(backup, output);
    throw error;
  }
}

function createBuildReport(
  materials1x: PackedRgbAtlas,
  materials2x: PackedRgbAtlas,
  masks1x: PackedGrayAtlas,
  masks2x: PackedGrayAtlas
): object {
  return {
    schemaVersion: 1,
    candidateId: BUILD_CONSTANTS.candidateId,
    result: "PASS",
    scope: "source promotion and completion staging only",
    runtimeApproved: false,
    atlasApproved: false,
    frameCounts: { materials: 102, transitionMasks: 64, edgeWarps: 2 },
    dimensions: {
      materials1x: [materials1x.width, materials1x.height],
      materials2x: [materials2x.width, materials2x.height],
      masks1x: [masks1x.width, masks1x.height],
      masks2x: [masks2x.width, masks2x.height]
    },
    bleed: {
      materials1xCheckedPixels: materials1x.bleedCheckedPixels,
      materials2xCheckedPixels: materials2x.bleedCheckedPixels,
      masks1xCheckedPixels: masks1x.bleedCheckedPixels,
      masks2xCheckedPixels: masks2x.bleedCheckedPixels,
      mismatches: 0
    },
    skippedGates: ["runtime upload", "blind comparison", "human approval", "AAA certification"],
    goldR12Boundary: "102-frame atlas includes bed and 16 cases; R12 scatter stamps remain a separate required identity layer"
  };
}

function hashOutputFiles(directory: string): Record<string, string> {
  return Object.fromEntries(
    listFiles(directory)
      .filter((file) => file !== "hashes.json")
      .map((file) => [file, sha256File(join(directory, file))])
  );
}

function validateBundle(directory: string): void {
  const ledger = JSON.parse(readFileSync(join(directory, "hashes.json"), "utf8")) as {
    files: Record<string, string>;
    bundleSha256: string;
  };
  if (bundleHash(ledger.files) !== ledger.bundleSha256) throw new Error("Bundle hash mismatch");
  for (const [file, expected] of Object.entries(ledger.files)) {
    if (sha256File(join(directory, file)) !== expected) throw new Error(`Output hash mismatch: ${file}`);
  }
  if (Object.keys(ledger.files).length !== listFiles(directory).length - 1) {
    throw new Error("Output hash ledger coverage mismatch");
  }
}

function bundleHash(files: Readonly<Record<string, string>>): string {
  const payload = Object.entries(files)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([file, hash]) => `${file}\0${hash}\n`)
    .join("");
  return createHash("sha256").update(payload).digest("hex");
}

function listFiles(directory: string, base = directory): string[] {
  return readdirSync(directory, { withFileTypes: true })
    .flatMap((entry) => {
      const absolute = join(directory, entry.name);
      return entry.isDirectory() ? listFiles(absolute, base) : [relative(base, absolute).split("\\").join("/")];
    })
    .sort();
}

function writeFile(relativePath: string, bytes: Buffer): void {
  const absolute = join(staging, relativePath);
  mkdirSync(dirname(absolute), { recursive: true });
  writeFileSync(absolute, bytes);
}

function writeJson(relativePath: string, value: object): void {
  writeFile(relativePath, Buffer.from(`${JSON.stringify(value, null, 2)}\n`, "utf8"));
}

function atlasRgb(atlas: PackedRgbAtlas) {
  return { width: atlas.width, height: atlas.height, rgb: atlas.rgb };
}

function atlasGray(atlas: PackedGrayAtlas) {
  return { width: atlas.width, height: atlas.height, gray: atlas.gray };
}

function assertRepositoryRoot(): void {
  if (
    !existsSync(resolve(repositoryRoot, "package.json")) ||
    !existsSync(resolve(repositoryRoot, "packages/content")) ||
    !existsSync(resolve(repositoryRoot, "assets/manifests"))
  ) {
    throw new Error("Run the completion atlas builder from the Epoch Foundry repository root");
  }
}

function readme(): string {
  return `# World surface completion atlas V1\n\nThis is a deterministic, source-promoted staging set for six materials, 64 shared transition masks, and two edge-warp fields. It is a completion candidate, not a Runtime, human, blind-test, or AAA approval.\n\nBuild from the repository root:\n\n\`\`\`bash\nnpx tsx tools/asset-pipeline/completion-sprint/world-surface-completion-v1/build-world-surface-completion-v1.ts\n\`\`\`\n\nThe 102-frame material contract contains each material bed and 16 corner-consistent microtiles. Gold R12 medium/large scatter stamps remain outside this fixed frame count and are still required for the full approved Gold identity. All candidate and approval flags remain false.\n`;
}
