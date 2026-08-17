import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  readFile
} from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R6_CATALOG_BASELINE_QUERY,
  UI_SHELL_R6_CATALOG_BLIND_VARIANT,
  UI_SHELL_R6_CATALOG_DEFINITIONS,
  UI_SHELL_R6_CATALOG_PROFILE,
  type UiShellR6CatalogCaptureRecord
} from "./ui-shell-r6-catalog-capture-config";

const CAPTURE_MANIFEST = "capture-manifest.json";
const HASH_LEDGER = "hashes.sha256";
const EXPECTED_BASELINE_ROLE = "qa-only-r5-atlas-v2-fixture";

export interface UiShellR6CatalogImmutableBaselineEvidence {
  readonly mode: "immutable-r5-baseline-byte-copy";
  readonly requestedRoundId: string;
  readonly sourceRoundId: string;
  readonly sourceRoot: string;
  readonly sourceRole: typeof EXPECTED_BASELINE_ROLE;
  readonly recapturedThisRound: false;
  readonly captureManifest: {
    readonly path: string;
    readonly sha256: string;
    readonly ledgerEntryVerified: true;
  };
  readonly hashLedger: {
    readonly path: string;
    readonly sha256: string;
    readonly baselineEntriesVerified: number;
  };
  readonly validation: {
    readonly status: "verified";
    readonly manifestRecordCount: number;
    readonly expectedRecordCount: number;
    readonly sourceManifestRecordsVerified: true;
    readonly sourcePathsVerified: true;
    readonly sourceDimensionsVerified: true;
    readonly sourceSha256Verified: true;
    readonly copiedBytesSha256Verified: true;
  };
  readonly files: readonly {
    readonly id: string;
    readonly sourcePath: string;
    readonly destinationPath: string;
    readonly sha256: string;
    readonly width: number;
    readonly height: number;
    readonly sourceManifestRecordVerified: true;
    readonly sourceLedgerEntryVerified: true;
    readonly copiedByteExact: true;
  }[];
}

export interface UiShellR6CatalogImmutableBaselineResult {
  readonly captures: readonly UiShellR6CatalogCaptureRecord[];
  readonly evidence: UiShellR6CatalogImmutableBaselineEvidence;
}

export async function materializeUiShellR6CatalogImmutableBaseline(
  options: {
    readonly visualQaRoot: string;
    readonly sourceRoundId: string;
    readonly destinationRoot: string;
  }
): Promise<UiShellR6CatalogImmutableBaselineResult> {
  const sourceRoundId = validateRoundId(options.sourceRoundId);
  const visualQaRoot = path.resolve(options.visualQaRoot);
  const sourceRoot = path.join(visualQaRoot, sourceRoundId);
  const destinationRoot = path.resolve(options.destinationRoot);
  const manifestPath = path.join(sourceRoot, CAPTURE_MANIFEST);
  const ledgerPath = path.join(sourceRoot, HASH_LEDGER);
  const [manifestBytes, ledgerBytes] = await Promise.all([
    readRequiredFile(
      manifestPath,
      `immutable baseline manifest is missing for ${sourceRoundId}`
    ),
    readRequiredFile(
      ledgerPath,
      `immutable baseline hash ledger is missing for ${sourceRoundId}`
    )
  ]);
  const manifestSha256 = sha256(manifestBytes);
  const ledgerSha256 = sha256(ledgerBytes);
  const manifest = parseManifest(manifestBytes, sourceRoundId);
  validateManifestBoundary(manifest, sourceRoundId);
  const ledger = parseHashLedger(ledgerBytes.toString("utf8"));
  invariant(
    ledger.get(CAPTURE_MANIFEST) === manifestSha256,
    `${sourceRoundId}: immutable baseline ledger does not authenticate ${CAPTURE_MANIFEST}`
  );

  const rawCaptures = manifest.captures;
  invariant(
    Array.isArray(rawCaptures),
    `${sourceRoundId}: capture manifest captures must be an array`
  );
  const rawBaselineCaptures = rawCaptures.filter(
    (value) => isRecord(value) && value.mode === "baseline"
  );
  invariant(
    rawBaselineCaptures.length === UI_SHELL_R6_CATALOG_DEFINITIONS.length,
    `${sourceRoundId}: expected ${UI_SHELL_R6_CATALOG_DEFINITIONS.length} immutable baseline records, found ${rawBaselineCaptures.length}`
  );

  const captures: UiShellR6CatalogCaptureRecord[] = [];
  const files: UiShellR6CatalogImmutableBaselineEvidence["files"][number][] = [];
  const seenIds = new Set<string>();
  await mkdir(path.join(destinationRoot, "baseline"), { recursive: true });

  for (const definition of UI_SHELL_R6_CATALOG_DEFINITIONS) {
    const rawCapture = rawBaselineCaptures.find(
      (value) => isRecord(value) && value.id === definition.id
    );
    invariant(
      isRecord(rawCapture),
      `${sourceRoundId}: missing immutable baseline record ${definition.id}`
    );
    invariant(
      !seenIds.has(definition.id),
      `${sourceRoundId}: duplicate immutable baseline record ${definition.id}`
    );
    seenIds.add(definition.id);
    const capture = validateBaselineCaptureRecord(
      rawCapture,
      definition,
      sourceRoundId
    );
    const expectedRelativePath = `baseline/${definition.filename}`;
    const sourceFile = path.join(sourceRoot, expectedRelativePath);
    const destinationFile = path.join(
      destinationRoot,
      expectedRelativePath
    );
    const sourceBytes = await readRequiredFile(
      sourceFile,
      `${sourceRoundId}: immutable baseline PNG is missing: ${expectedRelativePath}`
    );
    const sourceHash = sha256(sourceBytes);
    invariant(
      sourceHash === capture.sha256,
      `${sourceRoundId}: immutable baseline PNG SHA-256 differs for ${expectedRelativePath}`
    );
    invariant(
      ledger.get(expectedRelativePath) === capture.sha256,
      `${sourceRoundId}: immutable baseline ledger entry differs for ${expectedRelativePath}`
    );
    const dimensions = readPngDimensions(sourceBytes, sourceFile);
    const expectedWidth =
      definition.viewport.width * definition.deviceScaleFactor;
    const expectedHeight =
      definition.viewport.height * definition.deviceScaleFactor;
    invariant(
      dimensions.width === expectedWidth &&
        dimensions.height === expectedHeight,
      `${sourceRoundId}: immutable baseline PNG dimensions differ for ${expectedRelativePath}`
    );

    await copyFile(sourceFile, destinationFile);
    const copiedBytes = await readRequiredFile(
      destinationFile,
      `${sourceRoundId}: copied immutable baseline PNG is missing: ${expectedRelativePath}`
    );
    invariant(
      sha256(copiedBytes) === capture.sha256 &&
        copiedBytes.equals(sourceBytes),
      `${sourceRoundId}: immutable baseline byte copy differs for ${expectedRelativePath}`
    );
    const sourceRelativePath = path
      .relative(process.cwd(), sourceFile)
      .split(path.sep)
      .join("/");
    captures.push({
      ...capture,
      captureOrigin: {
        method: "immutable-baseline-byte-copy",
        sourceRoundId,
        sourceManifestSha256: manifestSha256,
        recapturedThisRound: false
      }
    });
    files.push({
      id: definition.id,
      sourcePath: sourceRelativePath,
      destinationPath: expectedRelativePath,
      sha256: capture.sha256,
      width: dimensions.width,
      height: dimensions.height,
      sourceManifestRecordVerified: true,
      sourceLedgerEntryVerified: true,
      copiedByteExact: true
    });
  }

  invariant(
    seenIds.size === rawBaselineCaptures.length,
    `${sourceRoundId}: immutable baseline manifest contains an unknown or duplicate baseline record`
  );
  const relativeSourceRoot = path
    .relative(process.cwd(), sourceRoot)
    .split(path.sep)
    .join("/");
  return {
    captures,
    evidence: {
      mode: "immutable-r5-baseline-byte-copy",
      requestedRoundId: options.sourceRoundId,
      sourceRoundId,
      sourceRoot: relativeSourceRoot,
      sourceRole: EXPECTED_BASELINE_ROLE,
      recapturedThisRound: false,
      captureManifest: {
        path: `${relativeSourceRoot}/${CAPTURE_MANIFEST}`,
        sha256: manifestSha256,
        ledgerEntryVerified: true
      },
      hashLedger: {
        path: `${relativeSourceRoot}/${HASH_LEDGER}`,
        sha256: ledgerSha256,
        baselineEntriesVerified: files.length
      },
      validation: {
        status: "verified",
        manifestRecordCount: rawBaselineCaptures.length,
        expectedRecordCount: UI_SHELL_R6_CATALOG_DEFINITIONS.length,
        sourceManifestRecordsVerified: true,
        sourcePathsVerified: true,
        sourceDimensionsVerified: true,
        sourceSha256Verified: true,
        copiedBytesSha256Verified: true
      },
      files
    }
  };
}

function validateManifestBoundary(
  manifest: Record<string, unknown>,
  sourceRoundId: string
): void {
  invariant(
    manifest.schemaVersion === 1,
    `${sourceRoundId}: immutable baseline manifest schema differs`
  );
  invariant(
    manifest.roundId === sourceRoundId,
    `${sourceRoundId}: immutable baseline manifest roundId differs`
  );
  invariant(
    manifest.comparisonProfile === UI_SHELL_R6_CATALOG_PROFILE,
    `${sourceRoundId}: immutable baseline comparison profile differs`
  );
  invariant(
    manifest.comparisonBoundary ===
      "explicit-r5-vs-r6-atlas-v2-fixture",
    `${sourceRoundId}: immutable baseline comparison boundary differs`
  );
  invariant(
    manifest.publicBlindVariant === UI_SHELL_R6_CATALOG_BLIND_VARIANT,
    `${sourceRoundId}: immutable baseline public variant differs`
  );
  const sources = recordField(
    manifest,
    "sources",
    `${sourceRoundId}: immutable baseline sources are missing`
  );
  const baseline = recordField(
    sources,
    "baseline",
    `${sourceRoundId}: immutable baseline source declaration is missing`
  );
  invariant(
    baseline.role === EXPECTED_BASELINE_ROLE,
    `${sourceRoundId}: immutable baseline source role must be ${EXPECTED_BASELINE_ROLE}`
  );
  invariant(
    baseline.query === UI_SHELL_R6_CATALOG_BASELINE_QUERY &&
      baseline.expectedAtlasVariant === "atlas-v2" &&
      baseline.expectedR6Projection === "absent",
    `${sourceRoundId}: immutable baseline source declaration differs`
  );
}

function validateBaselineCaptureRecord(
  raw: Record<string, unknown>,
  definition: (typeof UI_SHELL_R6_CATALOG_DEFINITIONS)[number],
  sourceRoundId: string
): UiShellR6CatalogCaptureRecord {
  const label = `${sourceRoundId}: immutable baseline record ${definition.id}`;
  const expectedFile = `baseline/${definition.filename}`;
  invariant(raw.id === definition.id, `${label} id differs`);
  invariant(raw.mode === "baseline", `${label} source mode differs`);
  invariant(raw.file === expectedFile, `${label} path differs`);
  invariant(raw.level === definition.level, `${label} level differs`);
  invariant(
    isSha256(raw.sha256),
    `${label} SHA-256 is missing or malformed`
  );
  const viewport = recordField(raw, "viewport", `${label} viewport is missing`);
  invariant(
    viewport.width === definition.viewport.width &&
      viewport.height === definition.viewport.height,
    `${label} viewport differs`
  );
  invariant(
    raw.deviceScaleFactor === definition.deviceScaleFactor,
    `${label} DPR differs`
  );
  const physicalPixels = recordField(
    raw,
    "physicalPixels",
    `${label} physicalPixels are missing`
  );
  invariant(
    physicalPixels.width ===
      definition.viewport.width * definition.deviceScaleFactor &&
      physicalPixels.height ===
        definition.viewport.height * definition.deviceScaleFactor,
    `${label} physical dimensions differ`
  );
  invariant(
    raw.atlasState === "ready" &&
      raw.atlasVariant === "atlas-v2" &&
      raw.fixtureRole === "r5-atlas-v2" &&
      raw.r6PanelEnabled === false &&
      raw.r6Token === "" &&
      raw.semanticGlyphsVisible === 0 &&
      raw.frameHashStable === true,
    `${label} does not describe the frozen R5 projection`
  );
  invariant(
    typeof raw.legacyGlyphsVisible === "number" &&
      stringArray(raw.contentIds) &&
      stringArray(raw.glyphTokens) &&
      stringArray(raw.visibleAssetIds) &&
      stringArray(raw.atlasRequests),
    `${label} capture metadata differs`
  );
  const scroll = recordField(raw, "scroll", `${label} scroll is missing`);
  invariant(
    typeof scroll.scrollTop === "number" &&
      typeof scroll.clientHeight === "number" &&
      typeof scroll.scrollHeight === "number" &&
      typeof scroll.scrollable === "boolean" &&
      typeof scroll.atEnd === "boolean" &&
      scroll.shellPresent === false &&
      scroll.cueVisible === false,
    `${label} scroll projection differs`
  );
  const reproducibility = recordField(
    raw,
    "reproducibility",
    `${label} reproducibility evidence is missing`
  );
  invariant(
    reproducibility.samples === 4 &&
      reproducibility.selection === "all-samples-exact" &&
      Array.isArray(reproducibility.uniqueHashes) &&
      reproducibility.uniqueHashes.length === 1 &&
      reproducibility.uniqueHashes[0] === raw.sha256,
    `${label} is not a four-context exact source record`
  );
  return raw as unknown as UiShellR6CatalogCaptureRecord;
}

function validateRoundId(value: string): string {
  const roundId = value.trim();
  invariant(
    /^[a-z0-9][a-z0-9._-]*$/i.test(roundId),
    "immutable baseline round must be a single artifacts/visual-qa round id"
  );
  return roundId;
}

function parseManifest(
  bytes: Buffer,
  sourceRoundId: string
): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new Error(
      `${sourceRoundId}: immutable baseline capture manifest is invalid JSON`
    );
  }
  invariant(
    isRecord(parsed),
    `${sourceRoundId}: immutable baseline capture manifest is not an object`
  );
  return parsed;
}

function parseHashLedger(value: string): Map<string, string> {
  const entries = new Map<string, string>();
  for (const line of value.trim().split(/\r?\n/u)) {
    const match = /^([a-f0-9]{64})  (.+)$/u.exec(line);
    invariant(match, `immutable baseline hash ledger has an invalid line`);
    const [, hash, filename] = match;
    invariant(
      hash !== undefined && filename !== undefined,
      "immutable baseline hash ledger entry is incomplete"
    );
    invariant(
      !entries.has(filename),
      `immutable baseline hash ledger repeats ${filename}`
    );
    entries.set(filename, hash);
  }
  return entries;
}

function readPngDimensions(
  bytes: Buffer,
  filename: string
): { readonly width: number; readonly height: number } {
  invariant(
    bytes.length >= 24 &&
      bytes.subarray(1, 4).toString("ascii") === "PNG",
    `${filename} is not a PNG`
  );
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20)
  };
}

async function readRequiredFile(
  filename: string,
  missingMessage: string
): Promise<Buffer> {
  try {
    return await readFile(filename);
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      throw new Error(missingMessage);
    }
    throw error;
  }
}

function recordField(
  record: Record<string, unknown>,
  field: string,
  message: string
): Record<string, unknown> {
  const value = record[field];
  invariant(isRecord(value), message);
  return value;
}

function stringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isSha256(value: unknown): value is string {
  return typeof value === "string" && /^[a-f0-9]{64}$/u.test(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
