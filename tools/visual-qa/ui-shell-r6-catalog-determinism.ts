import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R6_CATALOG_BLIND_VARIANT,
  UI_SHELL_R6_CATALOG_DEFINITIONS,
  UI_SHELL_R6_CATALOG_PROFILE
} from "./ui-shell-r6-catalog-capture-config";

export interface UiShellR6CatalogDeterminismResult {
  readonly firstRoot: string;
  readonly secondRoot: string;
  readonly comparisonProfile: string;
  readonly variant: string;
  readonly captures: number;
  readonly exactPngHashesMatch: true;
  readonly rawPngsUnmodified: true;
  readonly gateReferenceMatch: true;
  readonly fixtureMatch: true;
  readonly checks: readonly {
    readonly mode: "baseline" | "candidate";
    readonly filename: string;
    readonly sha256: string;
    readonly result: "raw-sha256-exact";
  }[];
}

export async function verifyUiShellR6CatalogDeterminism(
  firstDirectory: string,
  secondDirectory: string
): Promise<UiShellR6CatalogDeterminismResult> {
  const firstRoot = path.resolve(firstDirectory);
  const secondRoot = path.resolve(secondDirectory);
  const [firstManifest, secondManifest] = await Promise.all([
    readManifest(firstRoot),
    readManifest(secondRoot)
  ]);
  assertFormalManifest(firstManifest, firstRoot);
  assertFormalManifest(secondManifest, secondRoot);
  invariant(
    nestedText(firstManifest, "gateReference", "sha256") ===
      nestedText(secondManifest, "gateReference", "sha256"),
    "capture rounds use different R6 gate decisions"
  );
  invariant(
    text(firstManifest, "fixtureCanonicalSha256") ===
      text(secondManifest, "fixtureCanonicalSha256"),
    "capture rounds use different deterministic fixtures"
  );

  const checks: UiShellR6CatalogDeterminismResult["checks"][number][] = [];
  for (const mode of ["baseline", "candidate"] as const) {
    const [firstFiles, secondFiles] = await Promise.all([
      matchingPngFiles(path.join(firstRoot, mode)),
      matchingPngFiles(path.join(secondRoot, mode))
    ]);
    invariant(
      JSON.stringify(firstFiles) === JSON.stringify(secondFiles),
      `${mode}: capture filenames differ between rounds`
    );
    invariant(
      firstFiles.length === UI_SHELL_R6_CATALOG_DEFINITIONS.length,
      `${mode}: expected ${UI_SHELL_R6_CATALOG_DEFINITIONS.length} captures, found ${firstFiles.length}`
    );
    for (const filename of firstFiles) {
      const [firstBytes, secondBytes] = await Promise.all([
        readFile(path.join(firstRoot, mode, filename)),
        readFile(path.join(secondRoot, mode, filename))
      ]);
      const firstHash = sha256(firstBytes);
      const secondHash = sha256(secondBytes);
      invariant(
        firstHash === secondHash,
        `${mode}/${filename}: ${firstHash} != ${secondHash}`
      );
      checks.push({
        mode,
        filename,
        sha256: firstHash,
        result: "raw-sha256-exact"
      });
    }
  }
  invariant(
    checks.length === UI_SHELL_R6_CATALOG_DEFINITIONS.length * 2,
    `expected 14 exact captures, found ${checks.length}`
  );
  return {
    firstRoot,
    secondRoot,
    comparisonProfile: UI_SHELL_R6_CATALOG_PROFILE,
    variant: UI_SHELL_R6_CATALOG_BLIND_VARIANT,
    captures: checks.length,
    exactPngHashesMatch: true,
    rawPngsUnmodified: true,
    gateReferenceMatch: true,
    fixtureMatch: true,
    checks
  };
}

async function matchingPngFiles(directory: string): Promise<string[]> {
  return (await readdir(directory))
    .filter((filename) =>
      filename.endsWith(
        `--${UI_SHELL_R6_CATALOG_BLIND_VARIANT}.png`
      )
    )
    .sort();
}

async function readManifest(
  root: string
): Promise<Record<string, unknown>> {
  const parsed: unknown = JSON.parse(
    await readFile(path.join(root, "capture-manifest.json"), "utf8")
  );
  invariant(isRecord(parsed), `${root}: capture manifest is not an object`);
  return parsed;
}

function assertFormalManifest(
  manifest: Record<string, unknown>,
  root: string
): void {
  invariant(manifest.schemaVersion === 1, `${root}: manifest schema differs`);
  invariant(
    manifest.comparisonProfile === UI_SHELL_R6_CATALOG_PROFILE,
    `${root}: comparison profile differs`
  );
  invariant(
    manifest.comparisonBoundary ===
      "explicit-r5-vs-r6-atlas-v2-fixture",
    `${root}: comparison boundary differs`
  );
  invariant(
    manifest.blindRoundEligible === true,
    `${root}: blind scoring is not authorized`
  );
  invariant(
    manifest.publicBlindVariant ===
      UI_SHELL_R6_CATALOG_BLIND_VARIANT,
    `${root}: public blind variant differs`
  );
  invariant(
    manifest.runtimeApproved === false &&
      manifest.humanApproved === false &&
      manifest.aaaCertified === false,
    `${root}: decision boundary differs`
  );
  invariant(
    nestedText(manifest, "gateReference", "decision") === "PASS",
    `${root}: gate is not PASS`
  );
}

function nestedText(
  record: Record<string, unknown>,
  objectKey: string,
  field: string
): string {
  const nested = record[objectKey];
  invariant(isRecord(nested), `${objectKey} is not an object`);
  return text(nested, field);
}

function text(record: Record<string, unknown>, field: string): string {
  const value = record[field];
  invariant(typeof value === "string", `${field} must be text`);
  return value;
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
