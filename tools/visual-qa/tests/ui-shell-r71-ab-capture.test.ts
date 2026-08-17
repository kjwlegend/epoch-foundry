import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { installUiShellR71AbStaging } from
  "../ui-shell-r71-ab-atomic-staging";
import { uiShellR71AbFixtureAuthority } from
  "../ui-shell-r71-ab-browser";
import {
  UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY,
  UI_SHELL_R71_AB_CAPTURE_STABILITY,
  UI_SHELL_R71_AB_CAPTURE_STYLESHEET,
  realizeUiShellR71AbBrowserLaunchPolicy
} from "../ui-shell-r71-ab-capture-environment";
import {
  UI_SHELL_R71_AB_BASELINE_QUERY,
  UI_SHELL_R71_AB_CANDIDATE_QUERY,
  UI_SHELL_R71_AB_CONTEXT_IDS,
  UI_SHELL_R71_AB_DEFINITIONS,
  UI_SHELL_R71_AB_INSPECTION_POSITION,
  UI_SHELL_R71_AB_PROFILE,
  assertUiShellR71AbRoundOrder,
  resolveUiShellR71AbRoundRole,
  resolveUiShellR71AbRunPurpose,
  resolveUiShellR71AbSourceOrder,
  uiShellR71AbQuery,
  uiShellR71AbSourceRole,
  type UiShellR71AbActionJournalEntry,
  type UiShellR71AbCaptureRecord,
  type UiShellR71AbDefinition,
  type UiShellR71AbMode
} from "../ui-shell-r71-ab-capture-config";
import type { UiShellR71AbContextStabilityEvidence } from
  "../ui-shell-r71-ab-stability-observations";
import { verifyUiShellR71AbCapturePairs } from
  "../ui-shell-r71-ab-evidence";
import { loadUiShellR71AbGates } from
  "../ui-shell-r71-ab-gate";

const temporaryRoots: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((root) =>
    rm(root, { recursive: true, force: true })
  ));
});

describe("R7.1 formal A/B capture contract", () => {
  it("locks six intents at both desktop viewports and the 8/4 strata", () => {
    expect(UI_SHELL_R71_AB_PROFILE).toBe(
      "r7-r71-world-safe-formal-v1"
    );
    expect(UI_SHELL_R71_AB_DEFINITIONS).toHaveLength(12);
    expect(new Set(UI_SHELL_R71_AB_DEFINITIONS.map(({ pairId }) => pairId)).size)
      .toBe(12);
    expect(
      UI_SHELL_R71_AB_DEFINITIONS.filter(
        ({ stratum }) => stratum === "matched-state"
      )
    ).toHaveLength(8);
    expect(
      UI_SHELL_R71_AB_DEFINITIONS.filter(
        ({ stratum }) => stratum === "behavioral-outcome"
      )
    ).toHaveLength(4);
    for (const viewport of ["1440x900", "1920x1080"]) {
      expect(
        UI_SHELL_R71_AB_DEFINITIONS.filter(({ pairId }) =>
          pairId.startsWith(`${viewport}--`)
        )
      ).toHaveLength(6);
    }
  });

  it("locks exact source queries without a focus injection", () => {
    expect(UI_SHELL_R71_AB_BASELINE_QUERY).toBe(
      "/?visual-qa=1&ui-shell=atlas-v2"
    );
    expect(UI_SHELL_R71_AB_CANDIDATE_QUERY).toBe(
      "/?visual-qa=1&ui-shell=atlas-v2&ui-shell-r7=safe-frame"
    );
    expect(UI_SHELL_R71_AB_BASELINE_QUERY).not.toContain("focus=");
    expect(UI_SHELL_R71_AB_CANDIDATE_QUERY).not.toContain("focus=");
  });

  it("locks the neutral, focus-preserving raw capture environment", () => {
    expect(UI_SHELL_R71_AB_CAPTURE_STABILITY).toMatchObject({
      policyId: "ui-shell-r71-ab-capture-stability-v2",
      neutralPointer: {
        x: 0,
        y: 0,
        policy: "move-without-blurring-real-focus"
      },
      stylesheet: {
        allowedProperties: [
          "animation",
          "transition",
          "caret-color"
        ],
        installTiming: "after-actions-and-neutral-pointer",
        sha256: sha256(Buffer.from(UI_SHELL_R71_AB_CAPTURE_STYLESHEET))
      },
      barriers: [
        {
          id: "beforeWarm",
          documentFontsReady: true,
          animationFrames: 2
        },
        {
          id: "betweenWarmFinal",
          documentFontsReady: true,
          animationFrames: 2
        }
      ],
      screenshot: {
        animations: "disabled",
        caret: "hide",
        scale: "device",
        postProcessing: "forbidden"
      }
    });
    const {
      canonicalPolicySha256: capturePolicySha256,
      ...capturePolicy
    } = UI_SHELL_R71_AB_CAPTURE_STABILITY;
    expect(capturePolicySha256).toBe(
      sha256(Buffer.from(JSON.stringify(capturePolicy)))
    );
    expect(UI_SHELL_R71_AB_CAPTURE_STYLESHEET)
      .not.toContain("scroll-behavior");

    const {
      canonicalPolicySha256: launchPolicySha256,
      ...launchPolicy
    } = UI_SHELL_R71_AB_BROWSER_LAUNCH_POLICY;
    expect(launchPolicySha256).toBe(
      sha256(Buffer.from(JSON.stringify(launchPolicy)))
    );
    expect(launchPolicy.launchArgs).toEqual([
      "--disable-background-timer-throttling",
      "--disable-backgrounding-occluded-windows",
      "--disable-renderer-backgrounding",
      "--disable-font-subpixel-positioning",
      "--disable-gpu-compositing",
      "--disable-skia-runtime-opts",
      "--force-color-profile=srgb",
      "--use-angle=swiftshader",
      "--enable-unsafe-swiftshader"
    ]);
    expect(launchPolicy.launchArgs.join(" ")).not.toMatch(
      /disable-gpu-rasterization|disable-oop-rasterization|disable-accelerated-2d-canvas|num-raster-threads/u
    );
    const realized = realizeUiShellR71AbBrowserLaunchPolicy(
      "123.45.67-test"
    );
    expect(realized.browserVersion).toBe("123.45.67-test");
    expect(realized.realizedPolicySha256).toBe(sha256(Buffer.from(
      JSON.stringify({
        policyId: realized.policyId,
        engine: realized.engine,
        browserVersion: realized.browserVersion,
        launchArgs: realized.launchArgs
      })
    )));
  });

  it("validates the real factory material converter at -2,-1", () => {
    expect(uiShellR71AbFixtureAuthority()).toMatchObject({
      id: "factory",
      inspectionPosition: UI_SHELL_R71_AB_INSPECTION_POSITION,
      inspectionBuildingDefinitionId:
        "building.processor.material-converter"
    });
    expect(uiShellR71AbFixtureAuthority().canonicalSha256)
      .toMatch(/^[a-f0-9]{64}$/u);
  });

  it("requires baseline-first formal and candidate-first repeat ordering", () => {
    const formal = resolveUiShellR71AbRoundRole(undefined);
    const baselineFirst = resolveUiShellR71AbSourceOrder({});
    expect(formal).toBe("formal-source");
    expect(baselineFirst).toEqual(["baseline", "candidate"]);
    expect(() => assertUiShellR71AbRoundOrder(formal, baselineFirst))
      .not.toThrow();

    const repeat = resolveUiShellR71AbRoundRole(
      "independent-repeat-verification"
    );
    const candidateFirst = resolveUiShellR71AbSourceOrder({
      FLUXLOOM_UI_SHELL_R71_AB_SOURCE_ORDER: "candidate-first"
    });
    expect(candidateFirst).toEqual(["candidate", "baseline"]);
    expect(() => assertUiShellR71AbRoundOrder(repeat, candidateFirst))
      .not.toThrow();
    expect(() => assertUiShellR71AbRoundOrder(repeat, baselineFirst))
      .toThrow(/candidate first/u);
    expect(resolveUiShellR71AbRunPurpose(undefined))
      .toBe("formal-evidence");
    expect(resolveUiShellR71AbRunPurpose("diagnostic-only"))
      .toBe("diagnostic-only");
  });

  it("loads and hashes all three independent R7.1 gates", async () => {
    const gates = await loadUiShellR71AbGates(realGatePaths());
    expect(gates.map(({ gateType }) => gateType)).toEqual([
      "visual-first",
      "geometry",
      "accessibility-keyboard-isolation"
    ]);
    expect(gates.every(({ decisionSha256 }) =>
      /^[a-f0-9]{64}$/u.test(decisionSha256)
    )).toBe(true);
    expect(gates.every((gate) =>
      !gate.runtimeApproved && !gate.humanApproved && !gate.aaaCertified
    )).toBe(true);
    expect(gates[0]?.supportingFiles[0]?.sha256).toBe(
      "fb8fd5e731923cfb072e0a5d7ff019faf9ee2ebc865966d47b7435925973da13"
    );
  });

  it("fails closed when a gate changes the approval boundary", async () => {
    const root = await temporaryRoot("r71-gates-");
    const real = realGatePaths();
    const visualRoot = path.join(root, "visual");
    await mkdir(visualRoot, { recursive: true });
    const visual = JSON.parse(await readFile(
      real.visualDecisionPath!,
      "utf8"
    )) as Record<string, unknown>;
    visual.approvalBoundaries = {
      runtimeApproved: true,
      humanApproved: false,
      aaaCertified: false
    };
    await Promise.all([
      writeFile(
        path.join(visualRoot, "decision.json"),
        JSON.stringify(visual)
      ),
      writeFile(
        path.join(visualRoot, "visual-first-lock.json"),
        await readFile(path.join(
          path.dirname(real.visualDecisionPath!),
          "visual-first-lock.json"
        ))
      )
    ]);
    await expect(loadUiShellR71AbGates({
      ...real,
      visualDecisionPath: path.join(visualRoot, "decision.json")
    })).rejects.toThrow(/changed runtime, human, or AAA approval/u);
  });

  it("authenticates four exact contexts and the real behavioral outcome", async () => {
    const root = await temporaryRoot("r71-pairs-");
    const captures = await writeFakeCaptures(root);
    const checks = await verifyUiShellR71AbCapturePairs(root, captures);
    expect(checks).toHaveLength(12);
    expect(checks.filter(({ behavioralOutcomePreserved }) =>
      behavioralOutcomePreserved
    )).toHaveLength(4);
  });

  it("rejects a forged baseline inspector in a behavioral-outcome scene", async () => {
    const root = await temporaryRoot("r71-pairs-");
    const captures = await writeFakeCaptures(root);
    const target = captures.find(({ mode, stratum }) =>
      mode === "baseline" && stratum === "behavioral-outcome"
    );
    expect(target).toBeDefined();
    const forged = captures.map((capture) => capture === target
      ? {
          ...capture,
          finalState: {
            ...capture.finalState,
            inspectorOpen: true
          }
        }
      : capture
    ) as UiShellR71AbCaptureRecord[];
    await expect(verifyUiShellR71AbCapturePairs(root, forged))
      .rejects.toThrow(/baseline did not preserve real inspector-close/u);
  });

  it("installs staging atomically and never overwrites prior evidence", async () => {
    const root = await temporaryRoot("r71-atomic-");
    const staging = path.join(root, "round.staging");
    const output = path.join(root, "round");
    await mkdir(staging);
    await writeFile(path.join(staging, "marker"), "first");
    await installUiShellR71AbStaging(staging, output);
    await expect(readFile(path.join(output, "marker"), "utf8"))
      .resolves.toBe("first");

    const second = path.join(root, "round.second.staging");
    await mkdir(second);
    await writeFile(path.join(second, "marker"), "second");
    await expect(installUiShellR71AbStaging(second, output))
      .rejects.toThrow(/will not be overwritten/u);
    await expect(readFile(path.join(output, "marker"), "utf8"))
      .resolves.toBe("first");
    await expect(readFile(path.join(second, "marker"), "utf8"))
      .resolves.toBe("second");
  });
});

async function writeFakeCaptures(
  root: string
): Promise<UiShellR71AbCaptureRecord[]> {
  const captures: UiShellR71AbCaptureRecord[] = [];
  for (const mode of ["baseline", "candidate"] as const) {
    await mkdir(path.join(root, mode), { recursive: true });
    for (const definition of UI_SHELL_R71_AB_DEFINITIONS) {
      const bytes = fakePng(
        definition.viewport.width,
        definition.viewport.height,
        `${mode}/${definition.pairId}`
      );
      const hash = sha256(bytes);
      await writeFile(
        path.join(root, mode, definition.filename),
        bytes
      );
      captures.push(fakeCapture(mode, definition, hash));
    }
  }
  return captures;
}

function fakeCapture(
  mode: UiShellR71AbMode,
  definition: UiShellR71AbDefinition,
  hash: string
): UiShellR71AbCaptureRecord {
  const inspectorOpen = definition.inspectorAction &&
    (definition.catalogAction === "none" || mode === "candidate");
  const actions = actionJournal(definition);
  const stability = fakeStability(hash);
  return {
    pairId: definition.pairId,
    mode,
    sourceRole: uiShellR71AbSourceRole(mode),
    file: `${mode}/${definition.filename}`,
    sha256: hash,
    query: uiShellR71AbQuery(mode),
    viewport: definition.viewport,
    deviceScaleFactor: 1,
    physicalPixels: definition.viewport,
    intent: definition.intent,
    stratum: definition.stratum,
    fixture: {
      id: "factory",
      canonicalSha256: "a".repeat(64),
      inspectionPosition: UI_SHELL_R71_AB_INSPECTION_POSITION,
      inspectionBuildingDefinitionId:
        "building.processor.material-converter"
    },
    browser: "chromium test",
    actionJournal: actions,
    finalState: {
      activeElement: "test-focus",
      selectedPosition: inspectorOpen ? "-2,-1" : "",
      inspectionBuildingDefinitionId: inspectorOpen
        ? "building.processor.material-converter"
        : null,
      inspectorOpen,
      inspectorHeading: inspectorOpen ? "材料转换器" : null,
      catalogOpen: definition.catalogAction !== "none",
      catalogLevel: definition.catalogAction === "short"
        ? "entries"
        : definition.catalogAction === "long" ? "categories" : "closed",
      catalogContentIds: definition.catalogAction === "none"
        ? []
        : [definition.catalogAction],
      technologyTrackVisible: definition.catalogAction === "none",
      r7Token: mode === "candidate" ? "safe-frame" : "",
      r7CatalogOpen: mode === "candidate"
        ? String(definition.catalogAction !== "none") as "true" | "false"
        : "",
      r7InspectorOpen: mode === "candidate"
        ? String(inspectorOpen) as "true" | "false"
        : "",
      worldSafeInsets: mode === "candidate"
        ? { left: 310, right: 16, top: 118, bottom: 108 }
        : { left: null, right: null, top: null, bottom: null },
      geometry: {
        status: null,
        technology: null,
        catalog: null,
        inspector: null,
        tutorial: null,
        hint: null,
        dock: null
      },
      toolDockCenterErrorPx: mode === "candidate" ? 0 : null
    },
    stability,
    atlasRequests: ["/assets/generated/atlas.png"],
    pageErrors: [],
    consoleErrors: [],
    failedAtlasRequests: [],
    reproducibility: {
      contexts: 4,
      canonicalContext: "context-01",
      selection: "precommitted-context-01",
      policy: "all-context-warm-final-raw-exact",
      uniqueHashes: [hash],
      samples: UI_SHELL_R71_AB_CONTEXT_IDS.map((contextId) => ({
        contextId,
        warmSha256: hash,
        finalSha256: hash,
        stability
      }))
    }
  };
}

function fakeStability(
  finalStateDigestSha256: string
): UiShellR71AbContextStabilityEvidence {
  const edge = {
    descriptor: ".test",
    cssEdges: { left: 0, top: 0.5, right: 10, bottom: 10.5 },
    physicalEdges: { left: 0, top: 0.5, right: 10, bottom: 10.5 },
    integerAligned: {
      left: true,
      top: false,
      right: true,
      bottom: false
    }
  } as const;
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
      toolDock: edge,
      firstControl: edge,
      lastControl: edge
    }
  } as const;
  const checkpoint = (
    stage: "afterActions" | "beforeWarm" | "afterWarm" | "afterFinal"
  ) => ({
    stage,
    activeElement: "test-focus",
    fontsStatus: "loaded" as const,
    finalStateDigestSha256,
    geometryDigestSha256: "b".repeat(64)
  });
  return {
    pointer: {
      x: 0,
      y: 0,
      activeElementBefore: "test-focus",
      activeElementAfter: "test-focus",
      semanticStateDigestBefore: finalStateDigestSha256,
      semanticStateDigestAfter: finalStateDigestSha256,
      hitTarget: {
        descriptor: "canvas",
        tagName: "canvas",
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
      activeElementBefore: "test-focus",
      activeElementAfter: "test-focus",
      finalStateDigestBefore: finalStateDigestSha256,
      finalStateDigestAfter: finalStateDigestSha256,
      geometryDigestBefore: "b".repeat(64),
      geometryDigestAfter: "b".repeat(64)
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
      checkpoint("afterActions"),
      checkpoint("beforeWarm"),
      checkpoint("afterWarm"),
      checkpoint("afterFinal")
    ],
    renderObservations: [render, render, render],
    threeStageFinalStateDigestSha256: finalStateDigestSha256
  };
}

function actionJournal(
  definition: UiShellR71AbDefinition
): UiShellR71AbActionJournalEntry[] {
  const actions: UiShellR71AbActionJournalEntry["action"][] = [
    "resume-production-fixture"
  ];
  if (definition.inspectorAction) {
    actions.push("select-inspection-tool", "click-world-building");
  }
  if (definition.catalogAction !== "none") {
    actions.push("open-build-catalog");
  }
  if (definition.catalogAction === "short") {
    actions.push("open-catalog-category", "open-catalog-group");
  }
  return actions.map((action, index) => ({
    index: index + 1,
    action,
    target: action,
    activeElementAfter: "test-focus",
    observedOutcome: action
  }));
}

function realGatePaths() {
  const visualQa = path.resolve("artifacts", "visual-qa");
  return {
    visualDecisionPath: path.join(
      visualQa,
      "r-ui-shell-atlas-u4-r71-independent-20260802",
      "decision.json"
    ),
    geometryDecisionPath: path.join(
      visualQa,
      "r-ui-shell-atlas-u4-r71-geometry-audit-20260802",
      "decision.json"
    ),
    accessibilityDecisionPath: path.join(
      visualQa,
      "r-ui-shell-atlas-u4-r71-accessibility-audit-20260802",
      "decision.json"
    )
  };
}

async function temporaryRoot(prefix: string): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), prefix));
  temporaryRoots.push(root);
  return root;
}

function fakePng(width: number, height: number, marker: string): Buffer {
  const bytes = Buffer.alloc(24 + Buffer.byteLength(marker));
  bytes.set(Buffer.from([0x89, 0x50, 0x4e, 0x47, 13, 10, 26, 10]));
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
