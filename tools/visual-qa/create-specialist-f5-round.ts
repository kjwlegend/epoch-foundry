import { chromium, type Browser } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  readFile,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  createScoreEntry,
  type BlindScoreSubmission
} from "./blind-test-model";

interface CaptureRecord {
  readonly stateId: string;
  readonly variantId: string;
  readonly fixtureId: string;
  readonly fixtureSha256: string;
  readonly activeSaveSha256: string;
  readonly entrypointSha256: string;
  readonly file: string;
  readonly sha256: string;
  readonly tick: number;
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: number;
  readonly expectedWorldZoom: number;
  readonly visionDeficiency: string;
  readonly contrast: string;
  readonly reducedMotion: boolean;
  readonly pageErrors: readonly string[];
  readonly consoleErrors: readonly string[];
  readonly overflow: unknown;
  readonly actionEvidence: unknown;
  readonly specialistArt: {
    readonly requestedSpecialistArt: string;
    readonly actualSpecialistArt: string;
    readonly fallback: string | null;
  };
  readonly camera: unknown;
  readonly ui: unknown;
  readonly fontStatus: string;
  readonly art: unknown;
}

interface CaptureManifest {
  readonly schemaVersion: number;
  readonly roundId: string;
  readonly productionBuild: {
    readonly entrypointSha256: string;
    readonly contentVersion: string;
    readonly rulesetVersion: string;
    readonly browser: string;
    readonly operatingSystem: string;
  };
  readonly plans: readonly unknown[];
  readonly captures: readonly CaptureRecord[];
  readonly contactSheets: readonly {
    readonly id: string;
    readonly file: string;
    readonly sha256: string;
  }[];
}

interface CaptureSource {
  readonly root: string;
  readonly manifest: CaptureManifest;
  readonly captureRoots: ReadonlyMap<string, string>;
  readonly repairedKeys: readonly string[];
}

interface ValidatedPair {
  readonly pairKey: string;
  readonly stateId: string;
  readonly variantId: string;
  readonly baseline: CaptureRecord;
  readonly candidate: CaptureRecord;
  readonly screenshotDimensions: {
    readonly width: number;
    readonly height: number;
  };
  readonly valid: true;
}

interface InvalidPair {
  readonly pairKey: string;
  readonly stateId: string;
  readonly variantId: string;
  readonly reason: string;
  readonly valid: false;
}

const args = parseArgs(process.argv.slice(2));
const baselineRoot = path.resolve(requiredArg(args, "baseline"));
const candidateRoot = path.resolve(requiredArg(args, "candidate"));
const baselineRepairRoot = optionalResolvedArg(
  args,
  "repair-baseline"
);
const candidateRepairRoot = optionalResolvedArg(
  args,
  "repair-candidate"
);
const outputRoot = path.resolve(requiredArg(args, "output"));
const roundId = args.get("round") ?? path.basename(outputRoot);
const evaluatorCount = Number(args.get("evaluators") ?? "5");
if (!Number.isInteger(evaluatorCount) || evaluatorCount < 1) {
  throw new Error("--evaluators must be a positive integer");
}

const baselineSource = await readCaptureSource(
  baselineRoot,
  baselineRepairRoot
);
const candidateSource = await readCaptureSource(
  candidateRoot,
  candidateRepairRoot
);
const baselineManifest = baselineSource.manifest;
const candidateManifest = candidateSource.manifest;
const validation = await validateManifests(
  baselineSource,
  candidateSource
);
const validatedPairs = validation.validPairs;

await rm(outputRoot, { recursive: true, force: true });
await mkdir(outputRoot, { recursive: true });
await copyInternalSources(
  baselineSource,
  candidateSource
);

const blindPairs = selectBlindPairs(validatedPairs);
const browser = await chromium.launch();
const privateMappings: Array<Record<string, unknown>> = [];
const publicPackages: Array<Record<string, unknown>> = [];
try {
  for (
    let evaluatorIndex = 0;
    evaluatorIndex < evaluatorCount;
    evaluatorIndex += 1
  ) {
    const packageResult = await createEvaluatorPackage(
      browser,
      evaluatorIndex,
      blindPairs,
      baselineSource,
      candidateSource
    );
    privateMappings.push(...packageResult.privateMappings);
    publicPackages.push(packageResult.publicManifest);
  }
} finally {
  await browser.close();
}

const validity = {
  schemaVersion: 1,
  roundId,
  valid: validation.invalidPairs.length === 0,
  invalidPairCount: validation.invalidPairs.length,
  comparedPairCount:
    validatedPairs.length + validation.invalidPairs.length,
  equalityFields: [
    "production entrypoint",
    "content/ruleset/browser/OS",
    "capture plan",
    "fixture/save digest",
    "tick",
    "viewport/DPR/zoom",
    "camera",
    "DOM action and UI state",
    "accessibility profile",
    "common art mode",
    "pixel dimensions"
  ],
  allowedDifferences: [
    "specialist-art requested/actual mode",
    "screenshot bytes/hash"
  ],
  pairs: [
    ...validatedPairs.map((pair) => ({
      pairKey: pair.pairKey,
      stateId: pair.stateId,
      variantId: pair.variantId,
      fixtureId: pair.baseline.fixtureId,
      fixtureSha256: pair.baseline.fixtureSha256,
      activeSaveSha256: pair.baseline.activeSaveSha256,
      tick: pair.baseline.tick,
      camera: pair.baseline.camera,
      ui: pair.baseline.ui,
      screenshotDimensions: pair.screenshotDimensions,
      baselineSha256: pair.baseline.sha256,
      candidateSha256: pair.candidate.sha256,
      valid: true
    })),
    ...validation.invalidPairs
  ]
};
await writeJson("pair-validity.json", validity);
await mkdir(path.join(outputRoot, "private"), { recursive: true });
await writeJson(
  path.join("private", "pair-mapping.json"),
  {
    schemaVersion: 1,
    roundId,
    warning:
      "Do not expose this file before evaluator scores are locked.",
    sourceA: "rotated-v0",
    sourceB: "volumetric-v1",
    assignments: privateMappings
  }
);
await writeJson("manifest.json", {
  schemaVersion: 1,
  roundId,
  gate: "specialist-extraction-f5-same-scene-visual-qa",
  productionBuild:
    baselineManifest.productionBuild,
  comparedSources: {
    baseline: {
      id: "rotated-v0",
      repairedKeys: baselineSource.repairedKeys
    },
    candidate: {
      id: "volumetric-v1",
      repairedKeys: candidateSource.repairedKeys
    }
  },
  fullMatrix: {
    pairs:
      validatedPairs.length + validation.invalidPairs.length,
    validPairs: validatedPairs.length,
    invalidPairs: validation.invalidPairs.length
  },
  anonymousRound: {
    evaluators: evaluatorCount,
    pairsPerEvaluator: blindPairs.length,
    sourceLeftPerEvaluator: blindPairs.length / 2,
    packages: publicPackages
  },
  decisionBoundary:
    "Technical equality only. Anonymous preference scores remain empty; no retain decision is made here."
});
await writeHashes();

console.log(
  JSON.stringify(
    {
      roundId,
      outputRoot,
      validPairs: validatedPairs.length,
      invalidPairs: validation.invalidPairs.length,
      blindPairs: blindPairs.length,
      evaluatorPackages: evaluatorCount
    },
    null,
    2
  )
);

async function validateManifests(
  firstSource: CaptureSource,
  secondSource: CaptureSource
): Promise<{
  readonly validPairs: ValidatedPair[];
  readonly invalidPairs: InvalidPair[];
}> {
  const first = firstSource.manifest;
  const second = secondSource.manifest;
  assertEqual(
    "production build",
    commonProductionBuild(first.productionBuild),
    commonProductionBuild(second.productionBuild)
  );
  assertEqual("capture plans", first.plans, second.plans);
  const firstByKey = new Map(
    first.captures.map((capture) => [
      captureKey(capture),
      capture
    ])
  );
  const secondByKey = new Map(
    second.captures.map((capture) => [
      captureKey(capture),
      capture
    ])
  );
  assertEqual(
    "capture key set",
    [...firstByKey.keys()].sort(),
    [...secondByKey.keys()].sort()
  );

  const result: ValidatedPair[] = [];
  const invalidPairs: InvalidPair[] = [];
  for (const pairKey of [...firstByKey.keys()].sort()) {
    const baseline = requiredCapture(firstByKey, pairKey);
    const candidate = requiredCapture(secondByKey, pairKey);
    try {
      if (
        baseline.specialistArt.actualSpecialistArt !==
          "rotated-v0" ||
        baseline.specialistArt.fallback !== null
      ) {
        throw new Error(
          "baseline did not load rotated-v0 without fallback"
        );
      }
      if (
        candidate.specialistArt.actualSpecialistArt !==
          "volumetric-v1" ||
        candidate.specialistArt.fallback !== null
      ) {
        throw new Error(
          "candidate did not load volumetric-v1 without fallback"
        );
      }
      if (
        baseline.pageErrors.length > 0 ||
        baseline.consoleErrors.length > 0 ||
        candidate.pageErrors.length > 0 ||
        candidate.consoleErrors.length > 0
      ) {
        throw new Error("contains browser errors");
      }
      assertEqual(
        "same-scene fields",
        comparisonFields(baseline),
        comparisonFields(candidate)
      );
      const baselineDimensions = pngDimensions(
        await readFile(
          path.join(
            requiredCaptureRoot(firstSource, pairKey),
            baseline.file
          )
        )
      );
      const candidateDimensions = pngDimensions(
        await readFile(
          path.join(
            requiredCaptureRoot(secondSource, pairKey),
            candidate.file
          )
        )
      );
      assertEqual(
        "screenshot dimensions",
        baselineDimensions,
        candidateDimensions
      );
      result.push({
        pairKey,
        stateId: baseline.stateId,
        variantId: baseline.variantId,
        baseline,
        candidate,
        screenshotDimensions: baselineDimensions,
        valid: true
      });
    } catch (error) {
      invalidPairs.push({
        pairKey,
        stateId: baseline.stateId,
        variantId: baseline.variantId,
        reason:
          error instanceof Error ? error.message : String(error),
        valid: false
      });
    }
  }
  return { validPairs: result, invalidPairs };
}

function commonProductionBuild(
  build: CaptureManifest["productionBuild"]
): unknown {
  return {
    entrypointSha256: build.entrypointSha256,
    contentVersion: build.contentVersion,
    rulesetVersion: build.rulesetVersion,
    browser: build.browser,
    operatingSystem: build.operatingSystem
  };
}

function comparisonFields(capture: CaptureRecord): unknown {
  return {
    stateId: capture.stateId,
    variantId: capture.variantId,
    fixtureId: capture.fixtureId,
    fixtureSha256: capture.fixtureSha256,
    activeSaveSha256: capture.activeSaveSha256,
    entrypointSha256: capture.entrypointSha256,
    tick: capture.tick,
    viewport: capture.viewport,
    deviceScaleFactor: capture.deviceScaleFactor,
    expectedWorldZoom: capture.expectedWorldZoom,
    visionDeficiency: capture.visionDeficiency,
    contrast: capture.contrast,
    reducedMotion: capture.reducedMotion,
    overflow: capture.overflow,
    actionEvidence: capture.actionEvidence,
    camera: capture.camera,
    ui: capture.ui,
    fontStatus: capture.fontStatus,
    art: capture.art
  };
}

function selectBlindPairs(
  pairs: readonly ValidatedPair[]
): ValidatedPair[] {
  const selection = [
    "extraction::desktop-zoom-050",
    "extraction::desktop-zoom-100",
    "extraction::desktop-zoom-180",
    "forestry-east::desktop-zoom-100",
    "surface-north::desktop-zoom-100",
    "surface-east::desktop-zoom-100",
    "deep-east::desktop-zoom-100",
    "forestry-idle::desktop-zoom-100",
    "forestry-west::desktop-zoom-100",
    "forestry-ready::desktop-zoom-100",
    "blocked-before::desktop-zoom-100",
    "preview-valid::desktop-zoom-100",
    "preview-wrong-resource::desktop-zoom-100",
    "demolish-secondary::desktop-zoom-100",
    "extraction::narrow-default",
    "surface-east::narrow-default"
  ];
  const byKey = new Map(pairs.map((pair) => [pair.pairKey, pair]));
  const selected = selection.map((key) => {
    const pair = byKey.get(key);
    if (!pair) {
      throw new Error(`Blind selection is missing valid pair ${key}`);
    }
    return pair;
  });
  const sourcePairSignatures = new Set<string>();
  for (const pair of selected) {
    const signature = [
      pair.baseline.sha256,
      pair.candidate.sha256
    ]
      .sort()
      .join(":");
    if (sourcePairSignatures.has(signature)) {
      throw new Error(
        `Blind selection contains duplicate source pair ${pair.pairKey}`
      );
    }
    sourcePairSignatures.add(signature);
  }
  return selected;
}

async function createEvaluatorPackage(
  browser: Browser,
  evaluatorIndex: number,
  pairs: readonly ValidatedPair[],
  baselineSource: CaptureSource,
  candidateSource: CaptureSource
): Promise<{
  readonly privateMappings: Array<Record<string, unknown>>;
  readonly publicManifest: Record<string, unknown>;
}> {
  const evaluatorId = `evaluator-${String(
    evaluatorIndex + 1
  ).padStart(3, "0")}`;
  const packageRoot = path.join(
    outputRoot,
    "anonymous",
    evaluatorId
  );
  await mkdir(packageRoot, { recursive: true });
  const ranking = [...pairs]
    .map((pair) => ({
      pairKey: pair.pairKey,
      rank: sha256(
        `${roundId}:${evaluatorId}:${pair.pairKey}`
      )
    }))
    .sort((first, second) =>
      first.rank.localeCompare(second.rank)
    );
  const candidateLeft = new Set(
    ranking
      .slice(0, Math.floor(pairs.length / 2))
      .map(({ pairKey }) => pairKey)
  );
  const publicPairs: Array<Record<string, unknown>> = [];
  const privateMappings: Array<Record<string, unknown>> = [];
  const compositeHashes = new Set<string>();

  for (let index = 0; index < pairs.length; index += 1) {
    const pair = pairs[index]!;
    const isCandidateLeft = candidateLeft.has(pair.pairKey);
    const left = isCandidateLeft
      ? pair.candidate
      : pair.baseline;
    const right = isCandidateLeft
      ? pair.baseline
      : pair.candidate;
    const leftSource = isCandidateLeft
      ? candidateSource
      : baselineSource;
    const rightSource = isCandidateLeft
      ? baselineSource
      : candidateSource;
    const leftRoot = requiredCaptureRoot(
      leftSource,
      pair.pairKey
    );
    const rightRoot = requiredCaptureRoot(
      rightSource,
      pair.pairKey
    );
    const pairId = `pair-${String(index + 1).padStart(2, "0")}`;
    const rendered = await renderAnonymousPair(
      browser,
      leftRoot,
      left,
      rightRoot,
      right
    );
    if (compositeHashes.has(rendered.sha256)) {
      throw new Error(
        `${evaluatorId} contains duplicate anonymous composite at ${pair.pairKey}`
      );
    }
    compositeHashes.add(rendered.sha256);
    const pairDirectory = path.join(packageRoot, pairId);
    await mkdir(pairDirectory, { recursive: true });
    const temporaryPath = path.join(
      pairDirectory,
      "comparison.tmp.png"
    );
    await writeFile(temporaryPath, rendered.bytes);
    const opaqueFilename = `${rendered.sha256}.png`;
    await rename(
      temporaryPath,
      path.join(pairDirectory, opaqueFilename)
    );
    publicPairs.push({
      pairId,
      scene: neutralSceneName(pair.stateId),
      variant: neutralVariantName(pair.variantId),
      exposureSeconds: [5, 25],
      file: path.join(pairId, opaqueFilename),
      sha256: rendered.sha256,
      dimensions: rendered.dimensions
    });
    privateMappings.push({
      evaluatorId,
      pairId,
      pairKey: pair.pairKey,
      left: isCandidateLeft ? "source-b" : "source-a",
      leftSource: isCandidateLeft
        ? "volumetric-v1"
        : "rotated-v0",
      rightSource: isCandidateLeft
        ? "rotated-v0"
        : "volumetric-v1",
      leftCaptureSha256: left.sha256,
      rightCaptureSha256: right.sha256,
      anonymousSha256: rendered.sha256
    });
  }

  await writeFile(
    path.join(packageRoot, "README.md"),
    [
      "# Anonymous same-scene visual comparison",
      "",
      "Review only the images in this evaluator folder.",
      "Do not inspect sibling, internal, or private directories.",
      "In every composite, A is the left image and B is the right image.",
      "Use the fixed 5-second first impression and 25-second diagnostic pass.",
      "Do not zoom, inspect metadata, or search for image sources.",
      "The score template is intentionally empty.",
      ""
    ].join("\n")
  );
  const publicManifest = {
    schemaVersion: 1,
    roundId,
    evaluatorId,
    randomizationSeedSha256: sha256(
      `${roundId}:${evaluatorId}`
    ),
    leftBalance: {
      sourceA: pairs.length / 2,
      sourceB: pairs.length / 2
    },
    sideLayout: {
      A: "left",
      B: "right"
    },
    pairs: publicPairs
  };
  await writeFile(
    path.join(packageRoot, "pair-manifest.json"),
    `${JSON.stringify(publicManifest, null, 2)}\n`
  );
  const scoreTemplate: BlindScoreSubmission = {
    schemaVersion: 1,
    roundId,
    evaluatorId,
    entries: publicPairs.map(({ pairId }) =>
      createScoreEntry(String(pairId))
    )
  };
  await writeFile(
    path.join(packageRoot, "scores.json"),
    `${JSON.stringify(scoreTemplate, null, 2)}\n`
  );
  return {
    privateMappings,
    publicManifest
  };
}

async function renderAnonymousPair(
  browser: Browser,
  leftRoot: string,
  left: CaptureRecord,
  rightRoot: string,
  right: CaptureRecord
): Promise<{
  readonly bytes: Buffer;
  readonly sha256: string;
  readonly dimensions: {
    readonly width: number;
    readonly height: number;
  };
}> {
  const leftBytes = await readFile(path.join(leftRoot, left.file));
  const rightBytes = await readFile(path.join(rightRoot, right.file));
  const leftDimensions = pngDimensions(leftBytes);
  const rightDimensions = pngDimensions(rightBytes);
  assertEqual(
    "anonymous source dimensions",
    leftDimensions,
    rightDimensions
  );
  const portrait =
    leftDimensions.height > leftDimensions.width;
  const sideWidth = portrait ? 390 : 720;
  const sideHeight = Math.round(
    (leftDimensions.height / leftDimensions.width) *
      sideWidth
  );
  const gap = 14;
  const padding = 12;
  const headerHeight = 34;
  const width = sideWidth * 2 + gap + padding * 2;
  const height = sideHeight + headerHeight + padding * 2;
  const context = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
    colorScheme: "dark",
    reducedMotion: "reduce"
  });
  const page = await context.newPage();
  try {
    await page.setContent(`<!doctype html>
      <html><head><style>
      *{box-sizing:border-box}
      html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:#080d12;color:#e9edf1;font:600 14px system-ui,sans-serif}
      main{display:grid;grid-template-columns:${sideWidth}px ${sideWidth}px;gap:${gap}px;padding:${padding}px}
      figure{margin:0;width:${sideWidth}px}
      figcaption{height:${headerHeight}px;display:flex;align-items:center;justify-content:center;border:1px solid #314151;border-bottom:0;background:#111a23;letter-spacing:.12em}
      img{display:block;width:${sideWidth}px;height:${sideHeight}px;object-fit:fill;border:1px solid #314151}
      </style></head><body><main>
      <figure><figcaption>A · 左</figcaption><img alt="" src="data:image/png;base64,${leftBytes.toString(
        "base64"
      )}"></figure>
      <figure><figcaption>B · 右</figcaption><img alt="" src="data:image/png;base64,${rightBytes.toString(
        "base64"
      )}"></figure>
      </main></body></html>`);
    await page.waitForFunction(() =>
      [...document.images].every(
        (image) => image.complete && image.naturalWidth > 0
      )
    );
    const bytes = await page.screenshot({
      animations: "disabled",
      caret: "hide",
      scale: "css"
    });
    return {
      bytes,
      sha256: sha256(bytes),
      dimensions: pngDimensions(bytes)
    };
  } finally {
    await context.close();
  }
}

async function copyInternalSources(
  first: CaptureSource,
  second: CaptureSource
): Promise<void> {
  for (const source of [
    {
      id: "rotated-v0",
      captureSource: first
    },
    {
      id: "volumetric-v1",
      captureSource: second
    }
  ]) {
    const destination = path.join(
      outputRoot,
      "internal",
      "sources",
      source.id
    );
    await mkdir(path.join(destination, "captures"), {
      recursive: true
    });
    await mkdir(path.join(destination, "contact-sheets"), {
      recursive: true
    });
    await writeFile(
      path.join(destination, "capture-manifest.json"),
      `${JSON.stringify(source.captureSource.manifest, null, 2)}\n`
    );
    for (const capture of source.captureSource.manifest.captures) {
      const key = captureKey(capture);
      await copyFile(
        path.join(
          requiredCaptureRoot(source.captureSource, key),
          capture.file
        ),
        path.join(destination, capture.file)
      );
    }
    for (const sheet of source.captureSource.manifest
      .contactSheets) {
      await copyFile(
        path.join(source.captureSource.root, sheet.file),
        path.join(destination, sheet.file)
      );
    }
  }
}

async function writeHashes(): Promise<void> {
  const files = await collectFiles(outputRoot);
  const records = await Promise.all(
    files
      .filter(
        (file) =>
          file !== "SHA256SUMS.txt" &&
          file !== path.join("private", "pair-mapping.json") &&
          !(
            file.startsWith(`anonymous${path.sep}`) &&
            file.endsWith(`${path.sep}scores.json`)
          )
      )
      .map(async (file) => ({
        file,
        sha256: sha256(await readFile(path.join(outputRoot, file)))
      }))
  );
  await writeFile(
    path.join(outputRoot, "SHA256SUMS.txt"),
    `${records
      .sort((first, second) =>
        first.file.localeCompare(second.file)
      )
      .map(({ sha256: digest, file }) => `${digest}  ${file}`)
      .join("\n")}\n`
  );
}

async function collectFiles(
  root: string,
  relative = ""
): Promise<string[]> {
  const { readdir } = await import("node:fs/promises");
  const entries = await readdir(path.join(root, relative), {
    withFileTypes: true
  });
  const result: string[] = [];
  for (const entry of entries) {
    const entryRelative = path.join(relative, entry.name);
    if (entry.isDirectory()) {
      result.push(...(await collectFiles(root, entryRelative)));
    } else {
      result.push(entryRelative);
    }
  }
  return result;
}

async function readManifest(
  root: string
): Promise<CaptureManifest> {
  return JSON.parse(
    await readFile(
      path.join(root, "f4-capture-manifest.json"),
      "utf8"
    )
  ) as CaptureManifest;
}

async function readCaptureSource(
  root: string,
  repairRoot: string | null
): Promise<CaptureSource> {
  const manifest = await readManifest(root);
  const captures = new Map(
    manifest.captures.map((capture) => [
      captureKey(capture),
      capture
    ])
  );
  const captureRoots = new Map(
    manifest.captures.map((capture) => [
      captureKey(capture),
      root
    ])
  );
  const repairedKeys: string[] = [];
  if (repairRoot) {
    const repairManifest = await readManifest(repairRoot);
    assertEqual(
      "repair production build",
      commonProductionBuild(manifest.productionBuild),
      commonProductionBuild(repairManifest.productionBuild)
    );
    for (const repair of repairManifest.captures) {
      const key = captureKey(repair);
      const original = captures.get(key);
      if (!original) {
        throw new Error(
          `Repair capture ${key} does not exist in source matrix`
        );
      }
      if (
        original.specialistArt.actualSpecialistArt !==
        repair.specialistArt.actualSpecialistArt
      ) {
        throw new Error(
          `Repair capture ${key} changed specialist art source`
        );
      }
      const dimensions = pngDimensions(
        await readFile(path.join(repairRoot, repair.file))
      );
      assertEqual(
        `repair dimensions ${key}`,
        dimensions,
        {
          width:
            repair.viewport.width *
            repair.deviceScaleFactor,
          height:
            repair.viewport.height *
            repair.deviceScaleFactor
        }
      );
      captures.set(key, repair);
      captureRoots.set(key, repairRoot);
      repairedKeys.push(key);
    }
  }
  return {
    root,
    manifest: {
      ...manifest,
      captures: [...captures.values()],
      contactSheets:
        repairedKeys.length === 0 ? manifest.contactSheets : []
    },
    captureRoots,
    repairedKeys: repairedKeys.sort()
  };
}

function requiredCaptureRoot(
  source: CaptureSource,
  key: string
): string {
  const root = source.captureRoots.get(key);
  if (!root) {
    throw new Error(`Missing capture root for ${key}`);
  }
  return root;
}

function captureKey(capture: CaptureRecord): string {
  return `${capture.stateId}::${capture.variantId}`;
}

function requiredCapture(
  captures: ReadonlyMap<string, CaptureRecord>,
  key: string
): CaptureRecord {
  const capture = captures.get(key);
  if (!capture) throw new Error(`Missing capture ${key}`);
  return capture;
}

function neutralSceneName(stateId: string): string {
  return stateId
    .replaceAll("-", " ")
    .replace(/\b[a-z]/g, (value) => value.toUpperCase());
}

function neutralVariantName(variantId: string): string {
  if (variantId === "narrow-default") return "390x844 / 1x";
  if (variantId === "desktop-zoom-050")
    return "1440x900 / 0.5x";
  if (variantId === "desktop-zoom-180")
    return "1440x900 / 1.8x";
  return "1440x900 / 1x";
}

function pngDimensions(bytes: Buffer): {
  readonly width: number;
  readonly height: number;
} {
  if (
    bytes.length < 24 ||
    bytes.subarray(1, 4).toString("ascii") !== "PNG"
  ) {
    throw new Error("Expected a PNG image");
  }
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20)
  };
}

function assertEqual(
  label: string,
  first: unknown,
  second: unknown
): void {
  const firstSerialized = JSON.stringify(first);
  const secondSerialized = JSON.stringify(second);
  if (firstSerialized !== secondSerialized) {
    throw new Error(
      `${label} differs:\nA ${firstSerialized}\nB ${secondSerialized}`
    );
  }
}

async function writeJson(
  relativePath: string,
  value: unknown
): Promise<void> {
  const absolutePath = path.join(outputRoot, relativePath);
  await mkdir(path.dirname(absolutePath), { recursive: true });
  await writeFile(
    absolutePath,
    `${JSON.stringify(value, null, 2)}\n`
  );
}

function sha256(value: string | Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}

function parseArgs(
  values: readonly string[]
): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const flag = values[index];
    const value = values[index + 1];
    if (!flag?.startsWith("--") || value === undefined) {
      throw new Error(
        "Usage: --baseline <dir> --candidate <dir> --output <dir> [--repair-baseline <dir>] [--repair-candidate <dir>] [--round <id>] [--evaluators <count>]"
      );
    }
    result.set(flag.slice(2), value);
  }
  return result;
}

function optionalResolvedArg(
  values: ReadonlyMap<string, string>,
  name: string
): string | null {
  const value = values.get(name);
  return value ? path.resolve(value) : null;
}

function requiredArg(
  values: ReadonlyMap<string, string>,
  name: string
): string {
  const value = values.get(name);
  if (!value) throw new Error(`Missing --${name}`);
  return value;
}
