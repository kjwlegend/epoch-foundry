import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { UiShellR71AbDefinition } from
  "./ui-shell-r71-ab-capture-config";
import type {
  UiShellR71AbBrowserLaunchPolicy,
  UiShellR71AbCaptureStabilityPolicy
} from "./ui-shell-r71-ab-capture-environment";
import type { UiShellR71AbFixtureAuthority } from
  "./ui-shell-r71-ab-fixture-authority";
import type { UiShellR71AbProductionTree } from
  "./ui-shell-r71-ab-evidence";
import type { UiShellR711SourceProof } from
  "./ui-shell-r711-hard-corner-contract";

export interface UiShellR711TriggerManifest {
  readonly schemaVersion: 1;
  readonly kind: "ui-shell-r71x-hard-edge-trigger-proof";
  readonly roundId: string;
  readonly evidenceStatus: "post-fix-trigger-proof-only";
  readonly productionBuild: true;
  readonly productionTree: UiShellR71AbProductionTree;
  readonly capturePolicy: UiShellR71AbCaptureStabilityPolicy;
  readonly browserLaunchPolicy: UiShellR71AbBrowserLaunchPolicy;
  readonly fixture: UiShellR71AbFixtureAuthority & {
    readonly seed: number;
    readonly tick: number;
  };
  readonly scene: Pick<
    UiShellR71AbDefinition,
    "pairId" | "viewport" | "deviceScaleFactor" |
      "intent" | "stratum" | "inspectorAction" | "catalogAction"
  >;
  readonly sourceOrder: readonly ["baseline", "candidate"];
  readonly proofContract: {
    readonly freshChromiumProcessesPerSource: 2;
    readonly freshContextsPerProcess: 4;
    readonly rawEmissionsPerContext: 2;
    readonly rawEmissionsPerSource: 16;
    readonly rawComparison: "sha256-exact";
    readonly decodedComparison: "rgba-pixel-exact";
    readonly tolerance: "none";
    readonly postProcessing: "forbidden";
    readonly productionHardCornerComputedValue: "0px";
  };
  readonly proofPassed: true;
  readonly sources: Readonly<{
    baseline: UiShellR711SourceProof;
    candidate: UiShellR711SourceProof;
  }>;
  readonly postFixGateTupleCurrent: false;
  readonly eligibleForFormalSourceCapture: false;
  readonly eligibleForFormalAnonymousAB: false;
  readonly anonymousPackageGenerated: false;
  readonly formalAnonymousABCompleted: false;
  readonly runtimeApproved: false;
  readonly humanApproved: false;
  readonly aaaCertified: false;
}

export function renderUiShellR711TriggerReport(
  manifest: UiShellR711TriggerManifest
): string {
  const sourceRows = (["baseline", "candidate"] as const).map((mode) => {
    const proof = manifest.sources[mode];
    return `| ${mode} | ${proof.processCount} | ${proof.freshContextCount} | ${proof.rawEmissionCount} | \`${proof.singleRawSha256}\` | ${proof.decodedDifferingPixelsAcrossAllEmissions} |`;
  });
  return `# ${manifest.roundId} hard-edge trigger proof

> Status: post-fix trigger proof only. The post-fix visual, geometry, and accessibility gate tuple has not yet been rerun. Formal-source eligibility, anonymous A/B, Runtime approval, human approval, and AAA certification remain false.

## Authority

- Production tree: \`${manifest.productionTree.sha256}\` from the prebuilt post-fix \`dist\`.
- Capture policy: \`${manifest.capturePolicy.policyId}\` / \`${manifest.capturePolicy.canonicalPolicySha256}\`.
- Browser launch policy: \`${manifest.browserLaunchPolicy.policyId}\` / \`${manifest.browserLaunchPolicy.canonicalPolicySha256}\`.
- Scene: real \`factory\` fixture and \`${manifest.scene.pairId}\`; every context resumes the fixture and opens the long catalog through the player controls.
- Trigger: neutral pointer, real focus preserved, no hovered tool-dock descendant, control transforms \`none\`, and computed production border radius \`0px\` for brand sigil, catalog, tool, and rotate controls.

## Exactness result

| Source | Fresh processes | Fresh contexts | Raw emissions | Single raw SHA-256 | Decoded differing pixels |
| --- | ---: | ---: | ---: | --- | ---: |
${sourceRows.join("\n")}

Each source produced 16/16 identical raw PNG emissions across two newly launched Chromium processes. Every emission also decoded to the precommitted first emission with zero differing RGBA pixels and maximum channel delta zero. No tolerance, selection, post-processing, or pixel repair was used.

## Decision boundary

This proof closes only the hard-corner raster trigger. It does not revive pre-fix gates or authorize a formal R7.1 source round. All approval flags remain false until the complete post-fix regate sequence succeeds.
`;
}

export async function writeUiShellR711TriggerLedger(
  root: string,
  manifest: UiShellR711TriggerManifest,
  manifestPath: string,
  reportPath: string
): Promise<void> {
  const emissionEntries = Object.values(manifest.sources).flatMap(
    (source) => source.processes.flatMap((process) =>
      process.contexts.flatMap((context) =>
        context.emissions.map((emission) =>
          `${emission.sha256}  ${emission.file}`
        )
      )
    )
  );
  const entries = [
    ...emissionEntries,
    `${sha256(await readFile(manifestPath))}  capture-manifest.json`,
    `${sha256(await readFile(reportPath))}  evidence-report.md`
  ].sort();
  invariant(
    new Set(entries.map((entry) => entry.split("  ")[1])).size ===
      entries.length,
    "R7.1.1 trigger ledger paths are not unique"
  );
  await writeFile(path.join(root, "hashes.sha256"), `${entries.join("\n")}\n`);
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
