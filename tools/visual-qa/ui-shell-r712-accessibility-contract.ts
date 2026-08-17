import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const UI_SHELL_R712_ACCESSIBILITY_REVIEW_ID =
  "r-ui-shell-atlas-u4-r712-accessibility-audit-20260802";
export const UI_SHELL_R712_EXPECTED_PRODUCTION_TREE =
  "02391841ce176b1e2438937361dbb85bdcfe7531536e7eec36aa61e53fbacfb2";
export const UI_SHELL_R712_CANDIDATE_PATH =
  "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r7=safe-frame";
export const UI_SHELL_R712_POSITIVE_QUERY_PATHS = [
  UI_SHELL_R712_CANDIDATE_PATH,
  "/?ui-shell-r7=safe-frame&ui-shell=atlas-v2&visual-qa=1",
  "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r7=safe-frame&focus=0,0"
] as const;
export const UI_SHELL_R712_TRIGGER_ID =
  "r-ui-shell-atlas-u4-r712-hard-edge-trigger-20260802";
export const UI_SHELL_R712_TRIGGER_ROOT = path.posix.join(
  "artifacts",
  "visual-qa",
  UI_SHELL_R712_TRIGGER_ID
);

export const UI_SHELL_R712_R7_CUSTOM_PROPERTIES = [
  "--r7-safe-edge",
  "--r7-panel-gap",
  "--r7-left-occupancy",
  "--r7-right-occupancy",
  "--r7-world-left",
  "--r7-world-right",
  "--r7-world-top",
  "--r7-world-bottom",
  "--r7-world-width",
  "--r7-lower-feedback-bottom"
] as const;

export const UI_SHELL_R712_CORE_NON_TARGET_PATHS = [
  "/",
  "/?visual-qa=1&ui-shell=atlas-v1",
  "/?visual-qa=1&ui-shell=atlas-v2",
  "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r6=baseline"
] as const;

export const UI_SHELL_R712_NEAR_MISS_PATHS = [
  "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r7=SAFE-FRAME",
  "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r7=safe-frame-extra",
  "/?ui-shell=atlas-v2&ui-shell-r7=safe-frame",
  "/?visual-qa=01&ui-shell=atlas-v2&ui-shell-r7=safe-frame",
  "/?visual-qa=1&ui-shell=atlas-v2x&ui-shell-r7=safe-frame",
  "/?visual-qa=1&ui-shell=atlas-v1&ui-shell-r7=safe-frame"
] as const;

const EXPECTED_TRIGGER_HASHES = {
  "capture-manifest.json":
    "8dde8c85a39367df67f0856bfba9476a01540d8bef408c4ea6194bc3fb05370a",
  "evidence-report.md":
    "e5ef9d29aadf3e0a23e9cbaa59d3a93ac6a62d75c921f34f62f38ac2f44d6ad6",
  "hashes.sha256":
    "0735153419f92df1e3e514d31a2720eaa185b9e6d0316782d1b80231b39eb8e3"
} as const;

export interface UiShellR712TriggerBinding {
  readonly reviewId: typeof UI_SHELL_R712_TRIGGER_ID;
  readonly root: typeof UI_SHELL_R712_TRIGGER_ROOT;
  readonly manifestPath: string;
  readonly manifestSha256: string;
  readonly reportSha256: string;
  readonly ledgerSha256: string;
  readonly ledgerEntriesVerified: 34;
  readonly proofPassed: true;
  readonly productionTreeSha256:
    typeof UI_SHELL_R712_EXPECTED_PRODUCTION_TREE;
  readonly baseline: {
    readonly rawEmissionCount: 16;
    readonly singleRawSha256: string;
    readonly decodedDifferingPixels: 0;
    readonly decodedMaxChannelDelta: 0;
  };
  readonly candidate: {
    readonly rawEmissionCount: 16;
    readonly singleRawSha256: string;
    readonly decodedDifferingPixels: 0;
    readonly decodedMaxChannelDelta: 0;
  };
  readonly allTriggerApprovalsFalse: true;
}

export async function verifyUiShellR712TriggerBinding():
Promise<UiShellR712TriggerBinding> {
  const root = path.resolve(UI_SHELL_R712_TRIGGER_ROOT);
  const bytes = await Promise.all(
    Object.keys(EXPECTED_TRIGGER_HASHES).map((name) =>
      readFile(path.join(root, name))
    )
  );
  const actualHashes = Object.fromEntries(
    Object.keys(EXPECTED_TRIGGER_HASHES).map((name, index) => [
      name,
      sha256(bytes[index]!)
    ])
  );
  for (const [name, expected] of Object.entries(EXPECTED_TRIGGER_HASHES)) {
    invariant(actualHashes[name] === expected, `${name}: trigger hash differs`);
  }
  const manifest = asRecord(JSON.parse(bytes[0]!.toString("utf8")));
  invariant(manifest.roundId === UI_SHELL_R712_TRIGGER_ID, "trigger id differs");
  invariant(manifest.proofPassed === true, "trigger proof did not pass");
  const productionTree = asRecord(manifest.productionTree);
  invariant(
    productionTree.sha256 === UI_SHELL_R712_EXPECTED_PRODUCTION_TREE,
    "trigger production tree differs"
  );
  const sources = asRecord(manifest.sources);
  const baseline = verifySource(asRecord(sources.baseline), "baseline");
  const candidate = verifySource(asRecord(sources.candidate), "candidate");
  const falseFlags = [
    "postFixGateTupleCurrent",
    "eligibleForFormalSourceCapture",
    "eligibleForFormalAnonymousAB",
    "anonymousPackageGenerated",
    "formalAnonymousABCompleted",
    "runtimeApproved",
    "humanApproved",
    "aaaCertified"
  ];
  invariant(
    falseFlags.every((key) => manifest[key] === false),
    "trigger approval boundary differs"
  );
  const ledgerEntries = await verifyLedger(root, bytes[2]!.toString("utf8"));
  invariant(ledgerEntries === 34, `trigger ledger has ${ledgerEntries} entries`);
  return {
    reviewId: UI_SHELL_R712_TRIGGER_ID,
    root: UI_SHELL_R712_TRIGGER_ROOT,
    manifestPath: path.posix.join(
      UI_SHELL_R712_TRIGGER_ROOT,
      "capture-manifest.json"
    ),
    manifestSha256: actualHashes["capture-manifest.json"]!,
    reportSha256: actualHashes["evidence-report.md"]!,
    ledgerSha256: actualHashes["hashes.sha256"]!,
    ledgerEntriesVerified: 34,
    proofPassed: true,
    productionTreeSha256: UI_SHELL_R712_EXPECTED_PRODUCTION_TREE,
    baseline,
    candidate,
    allTriggerApprovalsFalse: true
  };
}

function verifySource(
  source: Record<string, unknown>,
  mode: "baseline" | "candidate"
) {
  invariant(source.mode === mode, `${mode}: trigger source identity differs`);
  invariant(source.rawEmissionCount === 16, `${mode}: emission count differs`);
  invariant(
    typeof source.singleRawSha256 === "string" &&
      /^[a-f0-9]{64}$/u.test(source.singleRawSha256),
    `${mode}: source hash is invalid`
  );
  invariant(
    source.decodedDifferingPixelsAcrossAllEmissions === 0 &&
      source.decodedMaxChannelDeltaAcrossAllEmissions === 0,
    `${mode}: decoded trigger comparison differs`
  );
  return {
    rawEmissionCount: 16 as const,
    singleRawSha256: source.singleRawSha256,
    decodedDifferingPixels: 0 as const,
    decodedMaxChannelDelta: 0 as const
  };
}

async function verifyLedger(root: string, ledger: string): Promise<number> {
  const lines = ledger.trim().split("\n");
  const paths = new Set<string>();
  for (const line of lines) {
    const match = /^([a-f0-9]{64})  (.+)$/u.exec(line);
    invariant(match, `invalid trigger ledger entry ${line}`);
    const [, expected, relative] = match;
    invariant(relative && !paths.has(relative), `duplicate ledger path ${relative}`);
    paths.add(relative);
    invariant(
      sha256(await readFile(path.join(root, relative))) === expected,
      `${relative}: trigger ledger verification failed`
    );
  }
  return lines.length;
}

function asRecord(value: unknown): Record<string, unknown> {
  invariant(value !== null && typeof value === "object", "record required");
  return value as Record<string, unknown>;
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
