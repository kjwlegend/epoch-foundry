import { createHash } from "node:crypto";
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  UI_SHELL_R6_CATALOG_BASELINE_QUERY,
  UI_SHELL_R6_CATALOG_BLIND_VARIANT,
  UI_SHELL_R6_CATALOG_CANDIDATE_QUERY,
  UI_SHELL_R6_CATALOG_DEFINITIONS,
  UI_SHELL_R6_CATALOG_PROFILE
} from "../ui-shell-r6-catalog-capture-config";
import { verifyUiShellR6CatalogDeterminism } from
  "../ui-shell-r6-catalog-determinism";
import { loadUiShellR6CatalogGate } from
  "../ui-shell-r6-catalog-gate";
import { materializeUiShellR6CatalogImmutableBaseline } from
  "../ui-shell-r6-catalog-immutable-baseline";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("R6 catalog formal evidence profile", () => {
  it("locks seven matched, source-neutral catalog scenes", () => {
    expect(UI_SHELL_R6_CATALOG_DEFINITIONS).toHaveLength(7);
    expect(
      UI_SHELL_R6_CATALOG_DEFINITIONS.filter(
        ({ level, viewport }) =>
          level === "groups" &&
          viewport.width === 1_440 &&
          viewport.height === 900
      )
    ).toHaveLength(4);
    expect(
      UI_SHELL_R6_CATALOG_DEFINITIONS.filter(
        ({ level }) => level === "entries"
      )
    ).toHaveLength(1);
    expect(
      UI_SHELL_R6_CATALOG_DEFINITIONS.filter(
        ({ level, viewport, deviceScaleFactor }) =>
          level === "categories" &&
          viewport.width === 960 &&
          viewport.height === 540 &&
          deviceScaleFactor === 2
      ).map(({ scrollPosition }) => scrollPosition)
    ).toEqual(["top", "end"]);
    expect(
      new Set(
        UI_SHELL_R6_CATALOG_DEFINITIONS.map(({ filename }) => filename)
      ).size
    ).toBe(7);
    expect(
      UI_SHELL_R6_CATALOG_DEFINITIONS.every(({ filename }) =>
        filename.endsWith(`--${UI_SHELL_R6_CATALOG_BLIND_VARIANT}.png`)
      )
    ).toBe(true);
  });

  it("keeps both sources on atlas-v2 and labels the R5 fixture explicitly", () => {
    expect(UI_SHELL_R6_CATALOG_CANDIDATE_QUERY).toBe(
      "/?visual-qa=1&ui-shell=atlas-v2"
    );
    expect(UI_SHELL_R6_CATALOG_BASELINE_QUERY).toContain(
      "ui-shell=atlas-v2"
    );
    expect(UI_SHELL_R6_CATALOG_BASELINE_QUERY).toContain(
      "ui-shell-r6=baseline"
    );
    expect(UI_SHELL_R6_CATALOG_BASELINE_QUERY).not.toContain(
      "ui-shell=css"
    );
  });

  it("rejects a non-R6 or boundary-changing gate", async () => {
    const root = await temporaryRoot("catalog-gate-");
    const decisionPath = path.join(root, "decision.json");
    const decision = validGate();
    await writeFile(decisionPath, JSON.stringify(decision));
    await expect(loadUiShellR6CatalogGate(decisionPath)).resolves.toMatchObject({
      reviewId: decision.reviewId,
      decision: "PASS"
    });

    await writeFile(
      decisionPath,
      JSON.stringify({
        ...decision,
        reviewId: "ui-shell-r5-review",
        reviewType: "independent-visual-first",
        evidenceStatus: "formal-source-authorized"
      })
    );
    await expect(loadUiShellR6CatalogGate(decisionPath)).rejects.toThrow(
      "does not identify the R6 catalog review"
    );

    await writeFile(
      decisionPath,
      JSON.stringify({ ...decision, humanApproved: true })
    );
    await expect(loadUiShellR6CatalogGate(decisionPath)).rejects.toThrow(
      "decision boundary"
    );
  });

  it("accepts the independent visual-first decision schema without rewriting it", async () => {
    const root = await temporaryRoot("catalog-gate-");
    const decisionPath = path.join(root, "decision.json");
    await writeFile(
      decisionPath,
      JSON.stringify({
        ...validGate(),
        candidate: "atlas-v2 R6",
        reviewId: undefined,
        reviewType: undefined,
        evidenceStatus: undefined,
        evidence: {
          visualFirstLock: "visual-first-lock.json",
          qaReport: "qa-report.md"
        }
      })
    );
    await expect(loadUiShellR6CatalogGate(decisionPath)).resolves.toMatchObject({
      reviewId: "atlas-v2 R6",
      reviewType: "independent-visual-first",
      evidenceStatus: "u4-r6-independent-pass",
      identitySource: "derived-independent-evidence"
    });
  });

  it("requires exact raw hashes across both complete rounds", async () => {
    const root = await temporaryRoot("catalog-determinism-");
    const first = path.join(root, "first");
    const second = path.join(root, "second");
    await Promise.all([writeRound(first), writeRound(second)]);

    await expect(
      verifyUiShellR6CatalogDeterminism(first, second)
    ).resolves.toMatchObject({
      comparisonProfile: UI_SHELL_R6_CATALOG_PROFILE,
      captures: 14,
      exactPngHashesMatch: true,
      gateReferenceMatch: true,
      fixtureMatch: true
    });

    await writeFile(
      path.join(
        second,
        "candidate",
        UI_SHELL_R6_CATALOG_DEFINITIONS[0]!.filename
      ),
      "changed"
    );
    await expect(
      verifyUiShellR6CatalogDeterminism(first, second)
    ).rejects.toThrow(" != ");
  });

  it("copies a manifest- and ledger-authenticated immutable R5 baseline byte-for-byte", async () => {
    const root = await temporaryRoot("catalog-immutable-baseline-");
    const visualQaRoot = path.join(root, "visual-qa");
    const destinationRoot = path.join(root, "destination");
    const roundId = "r6-frozen-source";
    await writeImmutableBaselineSource(visualQaRoot, roundId);

    const result = await materializeUiShellR6CatalogImmutableBaseline({
      visualQaRoot,
      sourceRoundId: roundId,
      destinationRoot
    });

    expect(result.captures).toHaveLength(7);
    expect(result.evidence).toMatchObject({
      mode: "immutable-r5-baseline-byte-copy",
      sourceRoundId: roundId,
      sourceRole: "qa-only-r5-atlas-v2-fixture",
      recapturedThisRound: false,
      validation: {
        status: "verified",
        sourceSha256Verified: true,
        copiedBytesSha256Verified: true
      }
    });
    for (const definition of UI_SHELL_R6_CATALOG_DEFINITIONS) {
      const relative = path.join("baseline", definition.filename);
      await expect(
        readFile(path.join(destinationRoot, relative))
      ).resolves.toEqual(
        await readFile(path.join(visualQaRoot, roundId, relative))
      );
    }
  });

  it("fails closed when an immutable baseline PNG is tampered", async () => {
    const root = await temporaryRoot("catalog-immutable-tamper-");
    const visualQaRoot = path.join(root, "visual-qa");
    const roundId = "r6-frozen-source";
    await writeImmutableBaselineSource(visualQaRoot, roundId);
    const first = UI_SHELL_R6_CATALOG_DEFINITIONS[0]!;
    await writeFile(
      path.join(visualQaRoot, roundId, "baseline", first.filename),
      fakePng(
        first.viewport.width * first.deviceScaleFactor,
        first.viewport.height * first.deviceScaleFactor,
        "tampered"
      )
    );

    await expect(
      materializeUiShellR6CatalogImmutableBaseline({
        visualQaRoot,
        sourceRoundId: roundId,
        destinationRoot: path.join(root, "destination")
      })
    ).rejects.toThrow("PNG SHA-256 differs");
  });

  it("fails closed when an immutable baseline PNG is missing", async () => {
    const root = await temporaryRoot("catalog-immutable-missing-");
    const visualQaRoot = path.join(root, "visual-qa");
    const roundId = "r6-frozen-source";
    await writeImmutableBaselineSource(visualQaRoot, roundId);
    const first = UI_SHELL_R6_CATALOG_DEFINITIONS[0]!;
    await rm(
      path.join(visualQaRoot, roundId, "baseline", first.filename)
    );

    await expect(
      materializeUiShellR6CatalogImmutableBaseline({
        visualQaRoot,
        sourceRoundId: roundId,
        destinationRoot: path.join(root, "destination")
      })
    ).rejects.toThrow("immutable baseline PNG is missing");
  });

  it("fails closed when the frozen source declares the wrong baseline role", async () => {
    const root = await temporaryRoot("catalog-immutable-role-");
    const visualQaRoot = path.join(root, "visual-qa");
    const roundId = "r6-frozen-source";
    await writeImmutableBaselineSource(
      visualQaRoot,
      roundId,
      "r6-atlas-v2-candidate"
    );

    await expect(
      materializeUiShellR6CatalogImmutableBaseline({
        visualQaRoot,
        sourceRoundId: roundId,
        destinationRoot: path.join(root, "destination")
      })
    ).rejects.toThrow("immutable baseline source role must be");
  });
});

function validGate() {
  return {
    schemaVersion: 1,
    reviewId: "ui-shell-r6-catalog-independent",
    reviewType: "r6-independent-visual-first",
    evidenceStatus: "u4-r6-agent-pass",
    decision: "PASS",
    eligibleForFormalAnonymousAB: true,
    newBlockingRegressions: false,
    severityCounts: { blocker: 0, major: 0, minor: 1, nit: 0 },
    runtimeApproved: false,
    aaaClaimApproved: false,
    humanApproved: false,
    aaaCertified: false
  } as const;
}

async function temporaryRoot(prefix: string): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}

async function writeRound(root: string): Promise<void> {
  await Promise.all([
    mkdir(path.join(root, "baseline"), { recursive: true }),
    mkdir(path.join(root, "candidate"), { recursive: true })
  ]);
  const manifest = {
    schemaVersion: 1,
    comparisonProfile: UI_SHELL_R6_CATALOG_PROFILE,
    comparisonBoundary: "explicit-r5-vs-r6-atlas-v2-fixture",
    blindRoundEligible: true,
    publicBlindVariant: UI_SHELL_R6_CATALOG_BLIND_VARIANT,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false,
    fixtureCanonicalSha256: "fixture-hash",
    gateReference: { decision: "PASS", sha256: "gate-hash" }
  };
  await writeFile(
    path.join(root, "capture-manifest.json"),
    JSON.stringify(manifest)
  );
  await Promise.all(
    (["baseline", "candidate"] as const).flatMap((mode) =>
      UI_SHELL_R6_CATALOG_DEFINITIONS.map(({ filename }, index) =>
        writeFile(
          path.join(root, mode, filename),
          `${mode}-${index}`
        )
      )
    )
  );
}

async function writeImmutableBaselineSource(
  visualQaRoot: string,
  roundId: string,
  baselineRole = "qa-only-r5-atlas-v2-fixture"
): Promise<void> {
  const sourceRoot = path.join(visualQaRoot, roundId);
  await mkdir(path.join(sourceRoot, "baseline"), { recursive: true });
  const captures = [];
  const hashes: Array<readonly [string, string]> = [];
  for (const [index, definition] of
    UI_SHELL_R6_CATALOG_DEFINITIONS.entries()) {
    const relative = `baseline/${definition.filename}`;
    const width = definition.viewport.width * definition.deviceScaleFactor;
    const height = definition.viewport.height * definition.deviceScaleFactor;
    const bytes = fakePng(width, height, `baseline-${index}`);
    const hash = sha256(bytes);
    await writeFile(path.join(sourceRoot, relative), bytes);
    hashes.push([relative, hash]);
    captures.push({
      id: definition.id,
      mode: "baseline",
      file: relative,
      sha256: hash,
      level: definition.level,
      viewport: definition.viewport,
      deviceScaleFactor: definition.deviceScaleFactor,
      physicalPixels: { width, height },
      atlasState: "ready",
      atlasVariant: "atlas-v2",
      fixtureRole: "r5-atlas-v2",
      r6PanelEnabled: false,
      r6Token: "",
      semanticGlyphsVisible: 0,
      legacyGlyphsVisible: definition.level === "categories" ? 0 : 1,
      contentIds: [`content.${definition.id}`],
      glyphTokens: definition.level === "categories" ? [] : ["general"],
      scroll: {
        scrollTop: 0,
        clientHeight: 100,
        scrollHeight: 100,
        scrollable: false,
        atEnd: true,
        shellPresent: false,
        cueVisible: false
      },
      visibleAssetIds: ["ui.frame.panel-docked"],
      atlasRequests: ["/assets/ui-shell.png"],
      frameHashStable: true,
      reproducibility: {
        samples: 4,
        uniqueHashes: [hash],
        selection: "all-samples-exact"
      }
    });
  }
  const manifest = {
    schemaVersion: 1,
    roundId,
    comparisonProfile: UI_SHELL_R6_CATALOG_PROFILE,
    comparisonBoundary: "explicit-r5-vs-r6-atlas-v2-fixture",
    publicBlindVariant: UI_SHELL_R6_CATALOG_BLIND_VARIANT,
    sources: {
      baseline: {
        role: baselineRole,
        query: UI_SHELL_R6_CATALOG_BASELINE_QUERY,
        expectedAtlasVariant: "atlas-v2",
        expectedR6Projection: "absent"
      }
    },
    captures
  };
  const manifestBytes = Buffer.from(
    `${JSON.stringify(manifest, null, 2)}\n`
  );
  await writeFile(path.join(sourceRoot, "capture-manifest.json"), manifestBytes);
  hashes.push(["capture-manifest.json", sha256(manifestBytes)]);
  await writeFile(
    path.join(sourceRoot, "hashes.sha256"),
    `${hashes
      .map(([filename, hash]) => `${hash}  ${filename}`)
      .sort()
      .join("\n")}\n`
  );
}

function fakePng(width: number, height: number, marker: string): Buffer {
  const bytes = Buffer.alloc(24 + Buffer.byteLength(marker));
  bytes.set(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  bytes.writeUInt32BE(13, 8);
  bytes.write("IHDR", 12, "ascii");
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  bytes.write(marker, 24, "utf8");
  return bytes;
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
