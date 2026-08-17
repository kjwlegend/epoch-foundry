import {
  mkdir,
  mkdtemp,
  readFile,
  readdir,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  assertFullAssetAuditCoverage,
  buildFullAssetAuditCoverage
} from "../full-asset-audit-coverage";
import { collectFullAssetAudit } from "../full-asset-audit-model";
import { renderDeterministicAssetInventory } from "../full-asset-audit-output";
import type { AssetAuditRecord } from "../full-asset-audit-schema";
import { replaceSvgCurrentColor } from "../full-asset-audit-thumbnails";
import {
  countAssetWallCards,
  renderAssetWallHtml,
  type AssetWallCoverage
} from "../full-asset-audit-wall";
import { stageAndPublishFullAssetAudit } from "../generate-full-asset-audit";

const temporaryRoots: string[] = [];
const HASH = "a".repeat(64);

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("full asset audit deterministic outputs", () => {
  it("keeps generated time and source mtimes out of the inventory", () => {
    const first = renderDeterministicAssetInventory([record()]);
    const second = renderDeterministicAssetInventory([record()]);

    expect(first).toBe(second);
    expect(first).not.toContain("generatedAt");
    expect(first).not.toContain("modifiedAt");
  });

  it("adds one stable wall card per record, including duplicate content", () => {
    const records = [
      record(),
      record({ relativePath: "docs/art/export/duplicate.svg" })
    ];
    const html = renderAssetWallHtml(records, {
      total: 2,
      runtimeImported: 0,
      duplicateFiles: 1,
      bytesLabel: "64 B"
    }, "TEST WALL");

    expect(countAssetWallCards(html)).toBe(2);
    expect(html).toContain("audit contrast");
    expect(html).toContain("EPOCH FOUNDRY / TEST WALL");
    expect(html).toContain("verdict refine");
    expect(html).toContain("data-asset-path=");
  });
});

describe("full asset audit coverage", () => {
  it("passes only when thumbnails and both walls cover their records", () => {
    const wall = wallCoverage(1);
    const coverage = buildFullAssetAuditCoverage({
      records: [record()],
      productionFocusRecordCount: 1,
      renderedThumbnailFiles: [`${HASH}.png`],
      allWall: wall,
      productionFocusWall: wall,
      renderFailureCount: 0
    });

    expect(coverage.passed).toBe(true);
    expect(coverage.auditDecisionRecordCount).toBe(1);
    expect(coverage.invalidAuditDecisions).toEqual([]);
    expect(coverage.invalidProvenanceAssociations).toEqual([]);
    expect(() => assertFullAssetAuditCoverage(coverage)).not.toThrow();
  });

  it("fails closed for a missing thumbnail, missing card, or render error", () => {
    const coverage = buildFullAssetAuditCoverage({
      records: [record()],
      productionFocusRecordCount: 1,
      renderedThumbnailFiles: [],
      allWall: wallCoverage(0),
      productionFocusWall: wallCoverage(0),
      renderFailureCount: 1
    });

    expect(coverage.passed).toBe(false);
    expect(coverage.issues).toEqual(expect.arrayContaining([
      "Missing 1 expected thumbnail(s)",
      "Thumbnail render failures: 1"
    ]));
    expect(() => assertFullAssetAuditCoverage(coverage)).toThrow(
      "Full asset audit coverage failed"
    );
  });
});

describe("full asset audit SVG visibility", () => {
  it("creates contrasting currentColor variants without changing source bytes", () => {
    const source = '<svg><path fill="currentColor" stroke="CURRENTCOLOR"/></svg>';

    const dark = replaceSvgCurrentColor(source, "#18272d");
    const light = replaceSvgCurrentColor(source, "#f5f1e6");

    expect(source).toContain("currentColor");
    expect(dark).not.toMatch(/currentColor/i);
    expect(dark).toContain("#18272d");
    expect(light).toContain("#f5f1e6");
    expect(dark).not.toBe(light);
  });

  it("records the audit-only treatment for currentColor SVG files", async () => {
    const root = await temporaryRoot();
    const sourceRoot = path.join(root, "assets/source/icons");
    await mkdir(sourceRoot, { recursive: true });
    await writeFile(
      path.join(sourceRoot, "white.svg"),
      '<svg viewBox="0 0 24 24"><path fill="currentColor" d="M0 0h24v24z"/></svg>'
    );

    const records = await collectFullAssetAudit(root);

    expect(records).toHaveLength(1);
    expect(records[0]?.thumbnailTreatment).toBe(
      "current-color-dual-contrast"
    );
  });
});

describe("full asset audit atomic publication", () => {
  it("preserves the previous result when staged generation fails", async () => {
    const root = await temporaryRoot();
    const output = path.join(root, "audit");
    await mkdir(output);
    await writeFile(path.join(output, "old.txt"), "old");

    await expect(
      stageAndPublishFullAssetAudit(output, async (staging) => {
        await writeFile(path.join(staging, "new.txt"), "new");
        throw new Error("render failed");
      })
    ).rejects.toThrow("render failed");

    expect(await readFile(path.join(output, "old.txt"), "utf8")).toBe("old");
    expect((await readdir(root)).some((file) => file.includes(".staging-")))
      .toBe(false);
  });

  it("publishes a complete staged result in one replacement", async () => {
    const root = await temporaryRoot();
    const output = path.join(root, "audit");
    await mkdir(output);
    await writeFile(path.join(output, "old.txt"), "old");

    await stageAndPublishFullAssetAudit(output, async (staging) => {
      await writeFile(path.join(staging, "new.txt"), "new");
    });

    expect(await readFile(path.join(output, "new.txt"), "utf8")).toBe("new");
    await expect(readFile(path.join(output, "old.txt"), "utf8"))
      .rejects.toMatchObject({ code: "ENOENT" });
  });
});

function record(
  overrides: Partial<AssetAuditRecord> = {}
): AssetAuditRecord {
  return {
    relativePath: "assets/source/icons/current-color.svg",
    extension: ".svg",
    bytes: 32,
    sha256: HASH,
    duplicateGroup: null,
    dimensions: { width: 24, height: 24, source: "svg-viewbox" },
    thumbnailTreatment: "current-color-dual-contrast",
    role: "source-master",
    area: "06-icons-catalog-tech",
    family: "test-icons",
    runtimeConsumers: [],
    runtimeStatus: "source-only",
    provenanceFiles: [],
    provenanceAliasOf: null,
    auditVerdict: "refine",
    auditReason: "Stable icon semantics need optical refinement.",
    auditDecisionRef:
      "docs/production/67-visual-system-reset-audit.md#4-家族判定",
    ...overrides
  };
}

function wallCoverage(count: number): AssetWallCoverage {
  return {
    expectedCards: count,
    htmlCards: count,
    domCards: count,
    imageElements: count,
    loadedImages: count
  };
}

async function temporaryRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "fluxloom-asset-audit-"));
  temporaryRoots.push(root);
  return root;
}
