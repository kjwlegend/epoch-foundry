import { readFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import type {
  Density,
  GrayAtlasRaster,
  MaterialSourceConfig,
  RgbAtlasRaster
} from "./model";
import {
  cropRgb,
  downsampleGray,
  downsampleRgb,
  readOpaqueGrayPng,
  readOpaqueRgbPng,
  sha256File
} from "./raster";
import {
  ALL_GRAY_SOURCES,
  BUILD_CONSTANTS,
  MATERIAL_SOURCES
} from "./source-config";

export interface ValidatedSourceRecord {
  readonly path: string;
  readonly ledger: string;
  readonly sha256: string;
  readonly ledgerSha256: string;
}

export function validateSourceLedgers(repositoryRoot: string): readonly ValidatedSourceRecord[] {
  const sourcePairs = [
    ...MATERIAL_SOURCES.flatMap((source) => [
      { path: source.bedMaster, ledger: source.ledger },
      { path: source.microtileMaster, ledger: source.ledger }
    ]),
    ...ALL_GRAY_SOURCES.map((source) => ({ path: source.master, ledger: source.ledger }))
  ];
  const records = new Map<string, ValidatedSourceRecord>();
  for (const pair of sourcePairs) {
    if (records.has(pair.path)) continue;
    const sourceAbsolute = resolve(repositoryRoot, pair.path);
    const ledgerAbsolute = resolve(repositoryRoot, pair.ledger);
    const actual = sha256File(sourceAbsolute);
    const expected = expectedHashFromLedger(repositoryRoot, ledgerAbsolute, sourceAbsolute);
    if (actual !== expected) {
      throw new Error(`Source hash mismatch for ${pair.path}: expected ${expected}, received ${actual}`);
    }
    records.set(pair.path, {
      path: pair.path,
      ledger: pair.ledger,
      sha256: actual,
      ledgerSha256: sha256File(ledgerAbsolute)
    });
  }
  return [...records.values()].sort((a, b) => a.path.localeCompare(b.path));
}

export function loadMaterialRasters(
  repositoryRoot: string,
  density: Density,
  sourceRecords: readonly ValidatedSourceRecord[]
): readonly RgbAtlasRaster[] {
  const factor = BUILD_CONSTANTS.sourceScale / density;
  return MATERIAL_SOURCES.flatMap((source) => {
    const bed = readOpaqueRgbPng(resolve(repositoryRoot, source.bedMaster), 448, 448);
    const sheet = readOpaqueRgbPng(resolve(repositoryRoot, source.microtileMaster), 896, 896);
    const bedRecord = requiredRecord(sourceRecords, source.bedMaster);
    const sheetRecord = requiredRecord(sourceRecords, source.microtileMaster);
    const rasters: RgbAtlasRaster[] = [
      {
        assetId: `${source.materialId}.bed`,
        kind: "material-bed",
        materialId: source.materialId,
        density,
        image: downsampleRgb(bed, factor),
        source: {
          path: source.bedMaster,
          sha256: bedRecord.sha256,
          sourceRect: [0, 0, 448, 448]
        },
        extrusionMode: "wrap",
        anchor: [0, 0]
      }
    ];
    for (let caseId = 0; caseId < 16; caseId += 1) {
      const sourceX = (caseId % 4) * 224;
      const sourceY = Math.floor(caseId / 4) * 224;
      rasters.push({
        assetId: `${source.materialId}.microtile.case-${String(caseId).padStart(2, "0")}`,
        kind: "material-microtile",
        materialId: source.materialId,
        density,
        image: downsampleRgb(cropRgb(sheet, sourceX, sourceY, 224, 224), factor),
        source: {
          path: source.microtileMaster,
          sha256: sheetRecord.sha256,
          sourceRect: [sourceX, sourceY, 224, 224]
        },
        extrusionMode: "wrap",
        anchor: [0, 0]
      });
    }
    return rasters;
  });
}

export function loadGrayRasters(
  repositoryRoot: string,
  density: Density,
  sourceRecords: readonly ValidatedSourceRecord[]
): readonly GrayAtlasRaster[] {
  const factor = BUILD_CONSTANTS.sourceScale / density;
  return ALL_GRAY_SOURCES.map((source) => {
    const [masterWidth, masterHeight] = source.masterSize;
    const master = readOpaqueGrayPng(
      resolve(repositoryRoot, source.master),
      masterWidth,
      masterHeight
    );
    const sourceRecord = requiredRecord(sourceRecords, source.master);
    const image = downsampleGray(master, factor);
    const expectedWidth = source.logicalSize[0] * density;
    const expectedHeight = source.logicalSize[1] * density;
    if (image.width !== expectedWidth || image.height !== expectedHeight) {
      throw new Error(`Logical size mismatch for ${source.assetId} @${density}x`);
    }
    return {
      assetId: source.assetId,
      kind: source.kind,
      density,
      image,
      source: {
        path: source.master,
        sha256: sourceRecord.sha256,
        sourceRect: [0, 0, masterWidth, masterHeight]
      },
      extrusionMode: source.extrusionMode,
      anchor: [0, 0]
    };
  });
}

export function materialSourceSummary(source: MaterialSourceConfig) {
  return {
    materialId: source.materialId,
    lineage: source.lineage,
    sourceStatus: source.sourceStatus,
    bedMaster: source.bedMaster,
    microtileMaster: source.microtileMaster,
    microtileWeight: source.microtileWeight,
    goldScatterRequiredForFullIdentity: source.goldScatterRequiredForFullIdentity ?? false,
    promotionApproved: false,
    runtimeApproved: false,
    atlasApproved: false
  };
}

function requiredRecord(
  records: readonly ValidatedSourceRecord[],
  sourcePath: string
): ValidatedSourceRecord {
  const record = records.find((candidate) => candidate.path === sourcePath);
  if (!record) throw new Error(`Missing validated source record for ${sourcePath}`);
  return record;
}

function expectedHashFromLedger(
  repositoryRoot: string,
  ledgerAbsolute: string,
  sourceAbsolute: string
): string {
  if (ledgerAbsolute.endsWith(".json")) {
    const document = JSON.parse(readFileSync(ledgerAbsolute, "utf8")) as {
      files?: Record<string, string>;
    };
    const key = unixPath(relative(dirname(ledgerAbsolute), sourceAbsolute));
    const expected = document.files?.[key];
    if (!expected) throw new Error(`JSON ledger ${ledgerAbsolute} does not cover ${key}`);
    return expected;
  }
  for (const line of readFileSync(ledgerAbsolute, "utf8").split(/\r?\n/u)) {
    const match = /^([0-9a-f]{64})\s{2}(.+)$/u.exec(line.trim());
    if (!match) continue;
    const listed = match[2] ?? "";
    const bases = listed.startsWith("assets/") || listed.startsWith("tools/")
      ? [repositoryRoot]
      : [dirname(ledgerAbsolute), dirname(dirname(ledgerAbsolute))];
    if (bases.some((base) => resolve(base, listed) === sourceAbsolute)) {
      return match[1] ?? "";
    }
  }
  throw new Error(`SHA ledger ${ledgerAbsolute} does not cover ${sourceAbsolute}`);
}

function unixPath(value: string): string {
  return value.split("\\").join("/");
}
