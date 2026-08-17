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
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_DEFINITIONS,
  UI_SHELL_R71_AB_PROFILE
} from "../ui-shell-r71-ab-capture-config";
import {
  UI_SHELL_R71_AB_CAPTURE_STABILITY,
  realizeUiShellR71AbBrowserLaunchPolicy
} from "../ui-shell-r71-ab-capture-environment";
import {
  UI_SHELL_R71_AB_BOUNDARY,
  verifyUiShellR71AbDeterminism,
  writeUiShellR71AbDeterminismEvidence
} from "../ui-shell-r71-ab-determinism";

const temporaryRoots: string[] = [];
const BROWSER_VERSION = "141.0.0";

afterEach(async () => {
  await Promise.all(
    temporaryRoots.splice(0).map((root) =>
      rm(root, { recursive: true, force: true })
    )
  );
});

describe("R7.1 formal A/B raw determinism", () => {
  it("authorizes only the formal source after 24/24 exact raw captures", async () => {
    const { formal, repeat, evidence } = await validRounds();
    const result = await verifyUiShellR71AbDeterminism(formal, repeat);
    expect(result).toMatchObject({
      status: "PASS",
      captures: 24,
      pairs: 12,
      rawExactCaptures: 24,
      exactPngHashesMatch: true,
      canonicalPolicySatisfied: true,
      runtimeApproved: false,
      humanApproved: false,
      aaaCertified: false
    });
    expect(result.authorizedPairs).toHaveLength(12);
    expect(result.authorizedPairs.every(
      ({ baseline, candidate }) =>
        baseline.path.startsWith(formal) &&
        candidate.path.startsWith(formal) &&
        baseline.sha256 !== candidate.sha256
    )).toBe(true);

    const written = await writeUiShellR71AbDeterminismEvidence(
      evidence,
      result
    );
    expect(written.authorization).toMatchObject({
      status: "authorized",
      authorized: true,
      formalSourceUnique: true,
      captures: 24,
      eligibleForAnonymousPackaging: true,
      runtimeApproved: false,
      humanApproved: false,
      aaaCertified: false
    });
    expect(written.authorization.sources).toHaveLength(24);
    const reportBytes = await readFile(written.determinismReportPath);
    expect(written.authorization.determinismReport.sha256).toBe(
      sha256(reportBytes)
    );
    const ledger = await readFile(written.hashLedgerPath, "utf8");
    expect(ledger).toContain("  determinism-report.json");
    expect(ledger).toContain("  formal-source-authorization.json");
  });

  it("rejects missing or tampered canonical PNG evidence", async () => {
    const first = await validRounds();
    const missing = path.join(
      first.repeat,
      "baseline",
      UI_SHELL_R71_AB_DEFINITIONS[0]!.filename
    );
    await rm(missing);
    await expect(
      verifyUiShellR71AbDeterminism(first.formal, first.repeat)
    ).rejects.toThrow(/hash ledger does not cover every file|canonical PNG is missing/);

    const second = await validRounds();
    const tampered = path.join(
      second.repeat,
      "candidate",
      UI_SHELL_R71_AB_DEFINITIONS[1]!.filename
    );
    await writeFile(tampered, "tampered");
    await expect(
      verifyUiShellR71AbDeterminism(second.formal, second.repeat)
    ).rejects.toThrow("modified after ledger creation");
  });

  it("rejects non-formal headers and tampered capture/browser policies", async () => {
    const cases: Array<{
      readonly mutate: (manifest: Record<string, unknown>) => void;
      readonly error: RegExp;
    }> = [
      { mutate: (manifest) => { manifest.schemaVersion = 2; }, error: /schema/ },
      { mutate: (manifest) => { manifest.roundRole = "formal-source"; }, error: /round role/ },
      { mutate: (manifest) => { manifest.runPurpose = "diagnostic-only"; }, error: /formal evidence purpose/ },
      { mutate: (manifest) => { manifest.evidenceStatus = "capture-stability-diagnostic-only"; }, error: /formal evidence purpose/ },
      { mutate: (manifest) => { manifest.comparisonProfile = "wrong"; }, error: /profile/ },
      {
        mutate: (manifest) => {
          const sources = manifest.sources as Record<string, Record<string, unknown>>;
          sources.baseline!.query = "/?focus=fake";
        },
        error: /baseline source/
      },
      {
        mutate: (manifest) => {
          const policy = manifest.determinismPolicy as Record<string, unknown>;
          policy.selection = "lowest-hash";
        },
        error: /all-context raw exact/
      },
      {
        mutate: (manifest) => {
          const stability = manifest.captureStability as
            Record<string, Record<string, unknown>>;
          stability.neutralPointer!.policy = "move-and-blur";
        },
        error: /capture stability policy/
      },
      {
        mutate: (manifest) => {
          const stability = manifest.captureStability as
            Record<string, unknown>;
          stability.canonicalPolicySha256 = "0".repeat(64);
        },
        error: /capture stability policy/
      },
      {
        mutate: (manifest) => {
          const policy = manifest.browserLaunchPolicy as
            Record<string, unknown>;
          policy.browserVersion = "140.0.0";
        },
        error: /realized browser launch policy/
      },
      {
        mutate: (manifest) => {
          const policy = manifest.browserLaunchPolicy as
            Record<string, unknown>;
          (policy.launchArgs as unknown[]).reverse();
        },
        error: /realized browser launch policy/
      },
      {
        mutate: (manifest) => {
          const policy = manifest.browserLaunchPolicy as
            Record<string, unknown>;
          policy.realizedPolicySha256 = "0".repeat(64);
        },
        error: /realized browser launch policy/
      }
    ];
    for (const testCase of cases) {
      const { formal, repeat } = await validRounds();
      await rewriteManifest(repeat, testCase.mutate);
      await expect(
        verifyUiShellR71AbDeterminism(formal, repeat)
      ).rejects.toThrow(testCase.error);
    }
  });

  it("rejects missing or tampered canonical/context stability evidence", async () => {
    const cases: Array<{
      readonly mutate: (capture: Record<string, unknown>) => void;
      readonly error: RegExp;
    }> = [
      {
        mutate: (capture) => { delete capture.stability; },
        error: /stability evidence must be an object/
      },
      {
        mutate: (capture) => {
          const samples = reproducibilitySamples(capture);
          delete (samples[0]! as Record<string, unknown>).stability;
        },
        error: /sample fields differ/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).pointer.x = 1;
        },
        error: /neutral pointer position, focus, or semantic state differs/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).pointer.activeElementAfter = "changed";
        },
        error: /neutral pointer position, focus, or semantic state differs/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).styleInstall.installedStylesheetSha256 =
            "0".repeat(64);
        },
        error: /stability stylesheet changed/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).barriers[0]!.animationFrames = 3;
        },
        error: /fixed barrier 1 differs/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).checkpoints[2]!.activeElement = "changed";
        },
        error: /checkpoint afterWarm differs/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).checkpoints[3]!
            .finalStateDigestSha256 = "0".repeat(64);
        },
        error: /checkpoint afterFinal differs/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).renderObservations[0]!
            .toolDockDescendantHoverCount = 1;
        },
        error: /hover, transform, hard corner, or DPR/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).renderObservations[1]!
            .transforms.catalogToggle = "matrix(1, 0, 0, 1, 0, -1)";
        },
        error: /hover, transform, hard corner, or DPR/
      },
      {
        mutate: (capture) => {
          stabilityRecord(capture).renderObservations[2]!
            .edges.toolDock.physicalEdges.top = 800;
        },
        error: /top edge evidence differs/
      },
      {
        mutate: (capture) => {
          reproducibilitySamples(capture)[1]!.stability.pointer
            .hitTarget.descriptor = "html";
        },
        error: /four-context stability evidence differs/
      }
    ];
    for (const testCase of cases) {
      const { formal, repeat } = await validRounds();
      await rewriteManifest(repeat, (manifest) => {
        const captures = manifest.captures as Record<string, unknown>[];
        testCase.mutate(captures[0]!);
      });
      await expect(
        verifyUiShellR71AbDeterminism(formal, repeat)
      ).rejects.toThrow(testCase.error);
    }
  });

  it("rejects cross-round action/state drift and same-pair source identity", async () => {
    const actionDrift = await validRounds();
    await rewriteManifest(actionDrift.repeat, (manifest) => {
      const captures = manifest.captures as Record<string, unknown>[];
      const journal = captures[0]!.actionJournal as Record<string, unknown>[];
      journal[0]!.observedOutcome = "changed-between-rounds";
    });
    await expect(
      verifyUiShellR71AbDeterminism(
        actionDrift.formal,
        actionDrift.repeat
      )
    ).rejects.toThrow("action journal differs");

    const identity = await validRounds({ identicalFirstPair: true });
    await expect(
      verifyUiShellR71AbDeterminism(identity.formal, identity.repeat)
    ).rejects.toThrow("baseline and candidate are pixel-identical");

    const browserPolicyDrift = await validRounds();
    await rewriteManifest(browserPolicyDrift.repeat, (manifest) => {
      const changedVersion = "142.0.0";
      manifest.browser = `chromium ${changedVersion}`;
      manifest.browserLaunchPolicy =
        realizeUiShellR71AbBrowserLaunchPolicy(changedVersion);
      const captures = manifest.captures as Record<string, unknown>[];
      for (const capture of captures) {
        capture.browser = `chromium ${changedVersion}`;
      }
    });
    await expect(
      verifyUiShellR71AbDeterminism(
        browserPolicyDrift.formal,
        browserPolicyDrift.repeat
      )
    ).rejects.toThrow(/browser\/capture policy/);
  });
});

interface MutableStabilityEvidence {
  readonly pointer: Record<string, unknown> & {
    readonly hitTarget: Record<string, unknown>;
  };
  readonly styleInstall: Record<string, unknown>;
  readonly barriers: Array<Record<string, unknown>>;
  readonly checkpoints: Array<Record<string, unknown>>;
  readonly renderObservations: Array<Record<string, unknown> & {
    readonly transforms: Record<string, unknown>;
    readonly edges: {
      readonly toolDock: {
        readonly physicalEdges: Record<string, unknown>;
      };
      readonly firstControl: {
        readonly physicalEdges: Record<string, unknown>;
      };
      readonly lastControl: {
        readonly physicalEdges: Record<string, unknown>;
      };
    };
  }>;
}

interface MutableContextSample extends Record<string, unknown> {
  readonly stability: MutableStabilityEvidence;
}

function stabilityRecord(
  capture: Record<string, unknown>
): MutableStabilityEvidence {
  return capture.stability as MutableStabilityEvidence;
}

function reproducibilitySamples(
  capture: Record<string, unknown>
): MutableContextSample[] {
  const reproducibility = capture.reproducibility as {
    readonly samples: MutableContextSample[];
  };
  return reproducibility.samples;
}

async function validRounds(
  options: { readonly identicalFirstPair?: boolean } = {}
): Promise<{ formal: string; repeat: string; evidence: string }> {
  const root = await mkdtemp(path.join(os.tmpdir(), "r71-determinism-"));
  temporaryRoots.push(root);
  const formal = path.join(root, "formal-round");
  const repeat = path.join(root, "repeat-round");
  const evidence = path.join(root, "determinism-evidence");
  await writeRound(formal, "formal-source", options);
  await writeRound(repeat, "independent-repeat-verification", options);
  return { formal, repeat, evidence };
}

async function writeRound(
  root: string,
  roundRole: "formal-source" | "independent-repeat-verification",
  options: { readonly identicalFirstPair?: boolean }
): Promise<void> {
  await Promise.all([
    mkdir(path.join(root, "baseline"), { recursive: true }),
    mkdir(path.join(root, "candidate"), { recursive: true })
  ]);
  const fixtureSha256 = sha256(Buffer.from("fixture"));
  const captures: Record<string, unknown>[] = [];
  const ledgerEntries: Array<readonly [string, string]> = [];
  for (const [index, definition] of UI_SHELL_R71_AB_DEFINITIONS.entries()) {
    let baselineBytes: Buffer | undefined;
    for (const mode of ["baseline", "candidate"] as const) {
      const relative = `${mode}/${definition.filename}`;
      const bytes =
        mode === "candidate" && index === 0 && options.identicalFirstPair
          ? baselineBytes!
          : fakePng(
              definition.viewport.width,
              definition.viewport.height,
              `${definition.pairId}-${mode}`
            );
      if (mode === "baseline") baselineBytes = bytes;
      const hash = sha256(bytes);
      const state = finalState(mode, definition.intent);
      const stability = stabilityEvidence(state);
      await writeFile(path.join(root, relative), bytes);
      ledgerEntries.push([relative, hash]);
      captures.push({
        pairId: definition.pairId,
        mode,
        sourceRole: mode === "baseline"
          ? "atlas-v2-baseline"
          : "atlas-v2-r71-safe-frame-candidate",
        file: relative,
        sha256: hash,
        query: mode === "baseline"
          ? UI_SHELL_R71_AB_BASELINE_QUERY
          : UI_SHELL_R71_AB_CANDIDATE_QUERY,
        viewport: definition.viewport,
        deviceScaleFactor: 1,
        physicalPixels: definition.viewport,
        intent: definition.intent,
        stratum: definition.stratum,
        fixture: {
          id: "factory",
          canonicalSha256: fixtureSha256,
          inspectionPosition: { x: -2, y: -1 },
          inspectionBuildingDefinitionId:
            "building.processor.material-converter"
        },
        browser: `chromium ${BROWSER_VERSION}`,
        actionJournal: [{
          index: 1,
          action: "resume-production-fixture",
          target: "body",
          activeElementAfter: "body",
          observedOutcome: "ready"
        }],
        finalState: state,
        stability,
        atlasRequests: ["/assets/ui-shell-atlas-v2.png"],
        pageErrors: [],
        consoleErrors: [],
        failedAtlasRequests: [],
        reproducibility: {
          contexts: 4,
          canonicalContext: "context-01",
          selection: "precommitted-context-01",
          policy: "all-context-warm-final-raw-exact",
          uniqueHashes: [hash],
          samples: [1, 2, 3, 4].map((context) => ({
            contextId: `context-${String(context).padStart(2, "0")}`,
            warmSha256: hash,
            finalSha256: hash,
            stability
          }))
        }
      });
    }
  }
  const manifest: Record<string, unknown> = {
    schemaVersion: 1,
    kind: "ui-shell-r71-ab-capture-manifest",
    roundId: path.basename(root),
    roundRole,
    runPurpose: "formal-evidence",
    evidenceStatus: "formal-source-capture-unscored",
    comparisonProfile: UI_SHELL_R71_AB_PROFILE,
    comparisonBoundary: UI_SHELL_R71_AB_BOUNDARY,
    sourceCaptureComplete: true,
    blindRoundEligible: false,
    anonymousPackageGenerated: false,
    preferenceDecision: "not-collected",
    agentPreflightPassed: false,
    eligibleForHumanDecisionRound: false,
    formalAnonymousABCompleted: false,
    runtimeApproved: false,
    humanApproved: false,
    aaaCertified: false,
    productionBuild: true,
    productionTree: {
      root: "apps/web/dist",
      sha256: sha256(Buffer.from("production")),
      files: [{
        path: "index.html",
        sha256: sha256(Buffer.from("index")),
        bytes: 5
      }]
    },
    fixture: {
      id: "factory",
      canonicalSha256: fixtureSha256,
      inspectionPosition: { x: -2, y: -1 },
      inspectionBuildingDefinitionId:
        "building.processor.material-converter",
      seed: 21,
      tick: 240
    },
    browser: `chromium ${BROWSER_VERSION}`,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: true,
    browserLaunchPolicy:
      realizeUiShellR71AbBrowserLaunchPolicy(BROWSER_VERSION),
    captureStability: UI_SHELL_R71_AB_CAPTURE_STABILITY,
    sourceCaptureOrder: roundRole === "formal-source"
      ? ["baseline", "candidate"]
      : ["candidate", "baseline"],
    sources: {
      baseline: {
        role: "atlas-v2-baseline",
        query: UI_SHELL_R71_AB_BASELINE_QUERY
      },
      candidate: {
        role: "atlas-v2-r71-safe-frame-candidate",
        query: UI_SHELL_R71_AB_CANDIDATE_QUERY
      }
    },
    determinismPolicy: {
      canonicalContext: "context-01",
      selection: "precommitted-context-01",
      contextComparison: "four-context-warm-final-raw-sha256-exact",
      crossRoundComparison:
        "twenty-four-canonical-png-raw-sha256-exact",
      tolerance: "none",
      postProcessing: "forbidden"
    },
    gateReferences: [
      {
        gateType: "visual-first",
        reviewId: "r71-visual",
        decisionPath: "visual/decision.json",
        decisionSha256: sha256(Buffer.from("visual")),
        decision: "PASS",
        severityCounts: { blocker: 0, major: 0, minor: 0 },
        eligibleForFormalAnonymousAB: true,
        runtimeApproved: false,
        humanApproved: false,
        aaaCertified: false,
        supportingFiles: [{
          path: "visual/visual-first-lock.json",
          sha256:
            "fb8fd5e731923cfb072e0a5d7ff019faf9ee2ebc865966d47b7435925973da13",
          role: "visual-first-lock"
        }]
      },
      {
        gateType: "geometry",
        reviewId: "r71-geometry",
        decisionPath: "geometry/decision.json",
        decisionSha256: sha256(Buffer.from("geometry")),
        decision: "PASS",
        severityCounts: { blocker: 0, major: 0, minor: 0 },
        eligibleForFormalAnonymousAB: true,
        runtimeApproved: false,
        humanApproved: false,
        aaaCertified: false,
        supportingFiles: []
      },
      {
        gateType: "accessibility-keyboard-isolation",
        reviewId: "r71-accessibility",
        decisionPath: "accessibility/decision.json",
        decisionSha256: sha256(Buffer.from("accessibility")),
        decision: "PASS",
        severityCounts: { blocker: 0, major: 0, minor: 0 },
        eligibleForFormalAnonymousAB: false,
        runtimeApproved: false,
        humanApproved: false,
        aaaCertified: false,
        supportingFiles: []
      }
    ],
    sceneContract: {
      scenesPerViewport: 6,
      viewports: 2,
      pairs: 12,
      canonicalCaptures: 24,
      browserContextCaptures: 96,
      matchedStatePairs: 8,
      behavioralOutcomePairs: 4
    },
    pairChecks: UI_SHELL_R71_AB_DEFINITIONS.map((definition) => ({
      pairId: definition.pairId,
      intent: definition.intent,
      stratum: definition.stratum,
      dimensionsMatch: true,
      fixtureMatch: true,
      userActionsMatch: true,
      sourcePixelsDiffer: true,
      behavioralOutcomePreserved:
        definition.stratum === "behavioral-outcome"
    })),
    captures
  };
  await writeManifestAndLedger(root, manifest, ledgerEntries);
}

async function rewriteManifest(
  root: string,
  mutate: (manifest: Record<string, unknown>) => void
): Promise<void> {
  const manifestPath = path.join(root, "capture-manifest.json");
  const manifest = JSON.parse(
    await readFile(manifestPath, "utf8")
  ) as Record<string, unknown>;
  mutate(manifest);
  const pngEntries: Array<readonly [string, string]> = [];
  for (const definition of UI_SHELL_R71_AB_DEFINITIONS) {
    for (const mode of ["baseline", "candidate"] as const) {
      const relative = `${mode}/${definition.filename}`;
      pngEntries.push([
        relative,
        sha256(await readFile(path.join(root, relative)))
      ]);
    }
  }
  await writeManifestAndLedger(root, manifest, pngEntries);
}

async function writeManifestAndLedger(
  root: string,
  manifest: Record<string, unknown>,
  pngEntries: readonly (readonly [string, string])[]
): Promise<void> {
  const manifestBytes = Buffer.from(`${JSON.stringify(manifest, null, 2)}\n`);
  await writeFile(path.join(root, "capture-manifest.json"), manifestBytes);
  const entries = [
    ...pngEntries,
    ["capture-manifest.json", sha256(manifestBytes)] as const
  ];
  await writeFile(
    path.join(root, "hashes.sha256"),
    `${entries.map(([filename, hash]) => `${hash}  ${filename}`).sort().join("\n")}\n`
  );
}

function fakePng(width: number, height: number, label: string): Buffer {
  const bytes = Buffer.alloc(96);
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(bytes, 0);
  bytes.writeUInt32BE(13, 8);
  bytes.write("IHDR", 12, "ascii");
  bytes.writeUInt32BE(width, 16);
  bytes.writeUInt32BE(height, 20);
  bytes.write(label, 24, "utf8");
  return bytes;
}

function finalState(
  mode: "baseline" | "candidate",
  intent: (typeof UI_SHELL_R71_AB_DEFINITIONS)[number]["intent"]
): Record<string, unknown> {
  const behavioral = intent.startsWith("inspector-then-");
  const inspectorOpen = intent === "inspector-only" ||
    behavioral && mode === "candidate";
  const catalogOpen = intent.includes("catalog") &&
    intent !== "technology-track-no-catalog";
  const catalogLevel = intent.includes("short")
    ? "entries"
    : catalogOpen
      ? "categories"
      : "closed";
  const rect = {
    left: 16,
    top: 118,
    right: 300,
    bottom: 400,
    width: 284,
    height: 282
  };
  return {
    activeElement: "body",
    selectedPosition: intent.includes("inspector") ? "-2,-1" : "",
    inspectionBuildingDefinitionId: inspectorOpen
      ? "building.processor.material-converter"
      : null,
    inspectorOpen,
    inspectorHeading: inspectorOpen ? "材料转换器" : null,
    catalogOpen,
    catalogLevel,
    catalogContentIds: catalogOpen ? ["build-category.gathering"] : [],
    technologyTrackVisible: !catalogOpen,
    r7Token: mode === "candidate" ? "safe-frame" : "",
    r7CatalogOpen: mode === "candidate"
      ? String(catalogOpen)
      : "",
    r7InspectorOpen: mode === "candidate"
      ? String(inspectorOpen)
      : "",
    worldSafeInsets: {
      left: mode === "candidate" ? 310 : null,
      right: mode === "candidate" ? 16 : null,
      top: mode === "candidate" ? 118 : null,
      bottom: mode === "candidate" ? 16 : null
    },
    geometry: {
      status: rect,
      technology: catalogOpen ? null : rect,
      catalog: catalogOpen ? rect : null,
      inspector: inspectorOpen ? rect : null,
      tutorial: rect,
      hint: rect,
      dock: rect
    },
    toolDockCenterErrorPx: mode === "candidate" ? 0 : null
  };
}

function stabilityEvidence(
  state: Record<string, unknown>
): Record<string, unknown> {
  const activeElement = state.activeElement as string;
  const finalStateDigest = sha256(
    Buffer.from(JSON.stringify(state))
  );
  const geometryDigest = sha256(
    Buffer.from(JSON.stringify(state.geometry))
  );
  const render = {
    deviceScaleFactor: 1,
    toolDockDescendantHoverCount: 0,
    transforms: {
      catalogToggle: "none",
      rotateButton: "none"
    },
    hardCornerBorderRadii: {
      brandSigil: "0px",
      catalogToggle: "0px",
      toolButton: "0px",
      rotateButton: "0px"
    },
    edges: {
      toolDock: edgeEvidence(
        ".tool-dock",
        { left: 386, top: 799.40625, right: 1054, bottom: 880 }
      ),
      firstControl: edgeEvidence(
        "建造目录",
        { left: 394, top: 807.40625, right: 568, bottom: 870 }
      ),
      lastControl: edgeEvidence(
        ".rotate-button",
        { left: 934, top: 807.40625, right: 1046, bottom: 870 }
      )
    }
  };
  return {
    pointer: {
      x: 0,
      y: 0,
      activeElementBefore: activeElement,
      activeElementAfter: activeElement,
      semanticStateDigestBefore: semanticStateDigest(state),
      semanticStateDigestAfter: semanticStateDigest(state),
      hitTarget: {
        descriptor: "body",
        tagName: "body",
        id: "",
        className: "",
        role: null
      }
    },
    styleInstall: {
      timing: "after-actions-and-neutral-pointer",
      installedStyleCount: 1,
      installedStylesheetSha256:
        UI_SHELL_R71_AB_CAPTURE_STABILITY.stylesheet.sha256,
      activeElementBefore: activeElement,
      activeElementAfter: activeElement,
      finalStateDigestBefore: finalStateDigest,
      finalStateDigestAfter: finalStateDigest,
      geometryDigestBefore: geometryDigest,
      geometryDigestAfter: geometryDigest
    },
    barriers: [
      {
        barrierId: "beforeWarm",
        animationFrames: 2,
        fontsStatusBefore: "loaded",
        fontsStatusAfter: "loaded"
      },
      {
        barrierId: "betweenWarmFinal",
        animationFrames: 2,
        fontsStatusBefore: "loaded",
        fontsStatusAfter: "loaded"
      }
    ],
    checkpoints: [
      "afterActions",
      "beforeWarm",
      "afterWarm",
      "afterFinal"
    ].map((stage) => ({
      stage,
      activeElement,
      fontsStatus: "loaded",
      finalStateDigestSha256: finalStateDigest,
      geometryDigestSha256: geometryDigest
    })),
    renderObservations: [render, render, render],
    threeStageFinalStateDigestSha256: finalStateDigest
  };
}

function semanticStateDigest(state: Record<string, unknown>): string {
  const {
    geometry: _geometry,
    toolDockCenterErrorPx: _toolDockCenterErrorPx,
    ...semanticState
  } = state;
  return sha256(Buffer.from(JSON.stringify(semanticState)));
}

function edgeEvidence(
  descriptor: string,
  cssEdges: Record<"left" | "top" | "right" | "bottom", number>
): Record<string, unknown> {
  return {
    descriptor,
    cssEdges,
    physicalEdges: { ...cssEdges },
    integerAligned: {
      left: Number.isInteger(cssEdges.left),
      top: Number.isInteger(cssEdges.top),
      right: Number.isInteger(cssEdges.right),
      bottom: Number.isInteger(cssEdges.bottom)
    }
  };
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
