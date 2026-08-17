import { mkdir, mkdtemp, rm } from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import {
  collectFullAssetAudit,
  collectFullAssetAuditRunMetadata
} from "./full-asset-audit-model";
import {
  FULL_ASSET_AUDIT_ROUND_ID,
  writeFullAssetAuditOutputs
} from "./full-asset-audit-output";
import { publishStagedDirectory } from "./local-flow-diagnostic-artifacts";

export const FULL_ASSET_AUDIT_OUTPUT_ROOT = path.resolve(
  "artifacts/visual-qa/r-full-asset-audit-20260804-post-w3"
);

export async function generateFullAssetAudit(options: {
  readonly repositoryRoot?: string;
  readonly outputRoot?: string;
  readonly generatedAt?: string;
} = {}): Promise<void> {
  const repositoryRoot = options.repositoryRoot ?? path.resolve(".");
  const outputRoot = options.outputRoot ?? FULL_ASSET_AUDIT_OUTPUT_ROOT;
  const records = await collectFullAssetAudit(repositoryRoot);
  const runMetadata = await collectFullAssetAuditRunMetadata(
    repositoryRoot,
    records,
    FULL_ASSET_AUDIT_ROUND_ID,
    options.generatedAt ?? new Date().toISOString()
  );
  await stageAndPublishFullAssetAudit(outputRoot, async (stagingRoot) => {
    await writeFullAssetAuditOutputs({
      repositoryRoot,
      outputRoot: stagingRoot,
      records,
      runMetadata
    });
  });
  process.stdout.write(
    `Full asset audit complete: ${records.length} files -> ${outputRoot}\n`
  );
}

export async function stageAndPublishFullAssetAudit(
  outputRoot: string,
  build: (stagingRoot: string) => Promise<void>
): Promise<void> {
  await mkdir(path.dirname(outputRoot), { recursive: true });
  const stagingRoot = await mkdtemp(`${outputRoot}.staging-`);
  try {
    await build(stagingRoot);
    await publishStagedDirectory(stagingRoot, outputRoot);
  } finally {
    await rm(stagingRoot, { recursive: true, force: true });
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await generateFullAssetAudit();
}
