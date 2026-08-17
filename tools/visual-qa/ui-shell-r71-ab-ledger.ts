import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  UI_SHELL_R71_AB_MANIFEST,
  UI_SHELL_R71_AB_ROUND_LEDGER,
  type UiShellR71AbValidatedCapture
} from "./ui-shell-r71-ab-contract";

export interface UiShellR71AbAuthenticatedRoundEnvelope {
  readonly root: string;
  readonly manifest: Record<string, unknown>;
  readonly manifestSha256: string;
  readonly ledgerSha256: string;
  readonly ledger: ReadonlyMap<string, string>;
}

export async function readUiShellR71AbAuthenticatedRound(
  directory: string
): Promise<UiShellR71AbAuthenticatedRoundEnvelope> {
  const root = path.resolve(directory);
  const [manifestBytes, ledgerBytes] = await Promise.all([
    requiredFile(
      path.join(root, UI_SHELL_R71_AB_MANIFEST),
      `${root}: capture manifest is missing`
    ),
    requiredFile(
      path.join(root, UI_SHELL_R71_AB_ROUND_LEDGER),
      `${root}: hash ledger is missing`
    )
  ]);
  const manifest = parseManifest(manifestBytes, root);
  const ledger = parseLedger(ledgerBytes.toString("utf8"), root);
  const manifestSha256 = sha256(manifestBytes);
  invariant(
    ledger.get(UI_SHELL_R71_AB_MANIFEST) === manifestSha256,
    `${root}: hash ledger does not authenticate ${UI_SHELL_R71_AB_MANIFEST}`
  );
  await verifyLedgerCoverage(root, ledger);
  return {
    root,
    manifest,
    manifestSha256,
    ledgerSha256: sha256(ledgerBytes),
    ledger
  };
}

export async function verifyUiShellR71AbCapturePngs(
  root: string,
  captures: readonly UiShellR71AbValidatedCapture[]
): Promise<void> {
  await Promise.all(captures.map(async (capture) => {
    const filename = path.join(root, capture.file);
    const bytes = await requiredFile(
      filename,
      `${capture.mode}/${path.basename(capture.file)}: canonical PNG is missing`
    );
    invariant(
      bytes.length >= 24 &&
        bytes.subarray(0, 8).equals(
          Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])
        ),
      `${capture.mode}/${path.basename(capture.file)}: canonical file is not a PNG`
    );
    const physical = capture.raw.physicalPixels;
    invariant(
      isRecord(physical) &&
        bytes.readUInt32BE(16) === physical.width &&
        bytes.readUInt32BE(20) === physical.height,
      `${capture.mode}/${path.basename(capture.file)}: PNG dimensions differ`
    );
    invariant(
      sha256(bytes) === capture.sha256,
      `${capture.mode}/${path.basename(capture.file)}: PNG SHA-256 differs`
    );
  }));
}

async function verifyLedgerCoverage(
  root: string,
  ledger: ReadonlyMap<string, string>
): Promise<void> {
  const files = (await listFiles(root)).filter(
    (filename) => filename !== UI_SHELL_R71_AB_ROUND_LEDGER
  );
  invariant(
    files.length === ledger.size,
    `${root}: hash ledger does not cover every file`
  );
  for (const filename of files) {
    const expected = ledger.get(filename);
    invariant(expected, `${root}: hash ledger is missing ${filename}`);
    const bytes = await requiredFile(
      path.join(root, filename),
      `${root}: ${filename} is missing`
    );
    invariant(
      sha256(bytes) === expected,
      `${root}: ${filename} was modified after ledger creation`
    );
  }
}

async function listFiles(root: string, relative = ""): Promise<string[]> {
  const entries = await readdir(path.join(root, relative), {
    withFileTypes: true
  });
  const files: string[] = [];
  for (const entry of entries) {
    const child = relative
      ? `${relative}/${entry.name}`
      : entry.name;
    if (entry.isDirectory()) files.push(...await listFiles(root, child));
    else if (entry.isFile()) files.push(child);
    else throw new Error(`${root}: unsupported ledger entry ${child}`);
  }
  return files.sort();
}

function parseLedger(value: string, root: string): Map<string, string> {
  const ledger = new Map<string, string>();
  invariant(value.trim().length > 0, `${root}: hash ledger is empty`);
  for (const line of value.trim().split(/\r?\n/u)) {
    const match = /^([a-f0-9]{64})  ([^\\].*)$/u.exec(line);
    invariant(match?.[1] && match[2], `${root}: hash ledger has an invalid line`);
    const filename = safeRelative(match[2], `${root}: invalid ledger path`);
    invariant(
      filename !== UI_SHELL_R71_AB_ROUND_LEDGER,
      `${root}: ledger cannot authenticate itself`
    );
    invariant(!ledger.has(filename), `${root}: hash ledger repeats ${filename}`);
    ledger.set(filename, match[1]);
  }
  return ledger;
}

function parseManifest(
  bytes: Buffer,
  root: string
): Record<string, unknown> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(bytes.toString("utf8"));
  } catch {
    throw new Error(`${root}: capture manifest is invalid JSON`);
  }
  invariant(isRecord(parsed), `${root}: capture manifest is not an object`);
  return parsed;
}

function safeRelative(value: string, message: string): string {
  const normalized = value.split(path.sep).join("/");
  invariant(
    normalized.length > 0 &&
      !path.posix.isAbsolute(normalized) &&
      !normalized.startsWith("../") &&
      !normalized.includes("/../") &&
      normalized !== ".." &&
      path.posix.normalize(normalized) === normalized,
    message
  );
  return normalized;
}

async function requiredFile(filename: string, message: string): Promise<Buffer> {
  try {
    return await readFile(filename);
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") throw new Error(message);
    throw error;
  }
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
