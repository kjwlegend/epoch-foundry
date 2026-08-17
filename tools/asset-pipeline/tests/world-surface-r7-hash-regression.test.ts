import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { FOREST_R7_WINDOWS } from "../world-surface-forest-r7-build-config";
import {
  FOREST_R7_FROZEN_PNG_SHA256,
  NEUTRAL_R7_FROZEN_MASTER_PNG_SHA256,
  assertForestR7FrozenCaseMaps,
  assertForestR7FrozenImageHashes,
  assertNeutralR7FrozenMasterHashes
} from "../world-surface-r7-hash-regression";
import { verifyR7HashManifests } from "../world-surface-r7-output-files";
import { assertR7OutputLeaseFree } from "../world-surface-r7-output-lease";
import { measureR7CaseFrequency } from "../world-surface-r7-qa";

const run = promisify(execFile);
const candidateBase = path.resolve(
  "assets/source/sprites/world/world-surface-v1/materials/qa-source/r7-candidates"
);
const forestRoot = path.join(candidateBase, "forest-rootmat");
const neutralRoot = path.join(candidateBase, "neutral-loam");

describe("R7 immutable hash regression", () => {
  it("locks ten Forest PNG bytes and six semantic case maps", async () => {
    const hashes = await readHashes(forestRoot, Object.keys(FOREST_R7_FROZEN_PNG_SHA256));
    expect(() => assertForestR7FrozenImageHashes(hashes)).not.toThrow();
    expect(() =>
      assertForestR7FrozenCaseMaps(measureR7CaseFrequency(FOREST_R7_WINDOWS))
    ).not.toThrow();
    expect(() =>
      assertForestR7FrozenImageHashes({
        ...hashes,
        [Object.keys(FOREST_R7_FROZEN_PNG_SHA256)[0]!]: "0".repeat(64)
      })
    ).toThrow(/hash drift/);
  });

  it("locks the two Neutral R7 master PNG bytes", async () => {
    const hashes = await readHashes(
      neutralRoot,
      Object.keys(NEUTRAL_R7_FROZEN_MASTER_PNG_SHA256)
    );
    expect(() => assertNeutralR7FrozenMasterHashes(hashes)).not.toThrow();
  });

  it("verifies both complete ledgers with no install lease held", async () => {
    await assertR7OutputLeaseFree(forestRoot);
    await assertR7OutputLeaseFree(neutralRoot);
    const forest = await verifyR7HashManifests(forestRoot);
    const neutral = await verifyR7HashManifests(neutralRoot);
    expect(forest.contentFileCount).toBeGreaterThan(0);
    expect(forest.ledgerFileCount).toBe(forest.contentFileCount + 1);
    expect(neutral.ledgerFileCount).toBe(neutral.contentFileCount + 1);
  });

  it("produces the same frozen file map in two independent Node processes", async () => {
    const script = [
      'const {createHash}=require("node:crypto")',
      'const {readFileSync}=require("node:fs")',
      'const root=process.argv[1]',
      'const files=JSON.parse(process.argv[2])',
      'const out=Object.fromEntries(files.map(file=>[file,createHash("sha256").update(readFileSync(require("node:path").join(root,file))).digest("hex")]))',
      'process.stdout.write(JSON.stringify(out))'
    ].join(";");
    const args = [
      "-e",
      script,
      forestRoot,
      JSON.stringify(Object.keys(FOREST_R7_FROZEN_PNG_SHA256))
    ];
    const first = JSON.parse((await run(process.execPath, args)).stdout) as Record<string, string>;
    const second = JSON.parse((await run(process.execPath, args)).stdout) as Record<string, string>;
    expect(first).toEqual(second);
    expect(first).toEqual(FOREST_R7_FROZEN_PNG_SHA256);
  });
});

async function readHashes(root: string, relatives: readonly string[]) {
  return Object.fromEntries(
    await Promise.all(
      relatives.map(async (relative) => [
        relative,
        createHash("sha256").update(await readFile(path.join(root, relative))).digest("hex")
      ] as const)
    )
  );
}
