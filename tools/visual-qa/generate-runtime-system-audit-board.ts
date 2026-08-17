import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import {
  A23_SCENE_IDS,
  assertAuditCoverage,
  AUDIT_ONLY_CANDIDATE_PALETTE,
  buildAuditCoverage,
  candidatePaletteSha256,
  MOTION_AUDIT_GROUPS,
  parseDefaultWorldPalette,
  RUNTIME_SYSTEM_AUDIT_ROUND_ID,
  RUNTIME_SYSTEM_BOARD_FILE,
  RUNTIME_SYSTEM_BOARD_HEIGHT,
  RUNTIME_SYSTEM_BOARD_WIDTH,
  type RuntimePaletteEntry
} from "./runtime-system-audit-model";

const REPOSITORY_ROOT = path.resolve(import.meta.dirname, "../..");
const OUTPUT_ROOT = path.join(
  REPOSITORY_ROOT,
  "artifacts/visual-qa",
  RUNTIME_SYSTEM_AUDIT_ROUND_ID
);
const A23_ROOT = path.join(
  REPOSITORY_ROOT,
  "artifacts/visual-qa/r-living-workshop-scenes-world-ui-r10-a23-20260803"
);
const MOTION_ROOT = path.join(
  REPOSITORY_ROOT,
  "artifacts/visual-qa/r-live-belt-cleat-world-r5-20260803"
);
const STYLE_ROOT = path.join(
  REPOSITORY_ROOT,
  "artifacts/visual-qa/r-living-workshop-style-frame-20260803"
);
const STYLE_FILE = "living-material-workshop-style-frame-r1.png";
const PALETTE_RELATIVE =
  "apps/web/src/presentation/renderer/world-palette.ts";

interface PngEvidence {
  readonly absolutePath: string;
  readonly relativePath: string;
  readonly width: number;
  readonly height: number;
  readonly bytes: number;
  readonly sha256: string;
  readonly expectedSha256: string;
}

interface A23CaptureManifest {
  readonly roundId: string;
  readonly build: {
    readonly contentVersion: string;
    readonly rulesetVersion: string;
    readonly browser: string;
    readonly worldRenderer: string;
    readonly captureMode: string;
  };
  readonly scenes: readonly {
    readonly id: string;
    readonly title: string;
    readonly purpose: string;
    readonly seed: number;
    readonly tick: number;
  }[];
  readonly captures: readonly {
    readonly sceneId: string;
    readonly file: string;
    readonly sha256: string;
    readonly tick: number;
    readonly viewport: { readonly width: number; readonly height: number };
    readonly captureDurationMs: number;
  }[];
}

interface MotionFrame {
  readonly phase: string;
  readonly index: number;
  readonly targetElapsedMs: number;
  readonly actualElapsedMs: number;
  readonly file: string;
  readonly sha256: string;
  readonly state: { readonly capturedAtIso: string };
}

interface MotionManifest {
  readonly schemaVersion: number;
  readonly status: string;
  readonly failClosed: boolean;
  readonly build: {
    readonly entrypointSha256: string;
    readonly contentVersion: string;
    readonly rulesetVersion: string;
    readonly browser: string;
  };
  readonly fixture: {
    readonly id: string;
    readonly seed: number;
    readonly installedTick: number;
  };
  readonly captureContract: {
    readonly canvasOnlyAnalysisCrop: {
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
    };
    readonly emptyTrackRoi: {
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
    };
  };
  readonly checkpoints: {
    readonly normalStartTick: { readonly tick: number };
    readonly normalEndTick: { readonly tick: number };
    readonly pausedEndTick: { readonly tick: number };
    readonly resumedEndTick: { readonly tick: number };
  };
  readonly media: {
    readonly frames: Readonly<Record<string, readonly MotionFrame[]>>;
  };
  readonly analysis: {
    readonly emptyTrack: {
      readonly surfaceMotionObserved: boolean;
      readonly pauseFrozen: boolean;
    };
  };
}

interface StyleManifest {
  readonly id: string;
  readonly generator: {
    readonly kind: string;
    readonly chromiumVersion: string;
    readonly wallClockInputs: readonly unknown[];
  };
  readonly productionBoundary: {
    readonly runtimeApproved: boolean;
    readonly productionApproved: boolean;
  };
  readonly exports: readonly {
    readonly file: string;
    readonly width: number;
    readonly height: number;
    readonly sha256: string;
  }[];
}

interface MotionBoardGroup {
  readonly id: string;
  readonly title: string;
  readonly roi: { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  readonly frames: readonly { readonly evidence: PngEvidence; readonly metadata: MotionFrame }[];
  readonly tickLabel: string;
}

interface DirectionEvidence {
  readonly title: string;
  readonly status: string;
  readonly evidence: PngEvidence;
  readonly metadata: string;
}

async function main(): Promise<void> {
  try {
    const evidence = await collectEvidence();
    assertAuditCoverage(evidence.coverage);
    await publishCompleteBoard(evidence);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await publishFailure(message);
    throw error;
  }
}

async function collectEvidence() {
  const a23ManifestPath = path.join(A23_ROOT, "capture-manifest.json");
  const a23Manifest = await readJson<A23CaptureManifest>(a23ManifestPath);
  const additionalGaps: string[] = [];
  if (a23Manifest.roundId !== path.basename(A23_ROOT)) {
    additionalGaps.push(`A23 round mismatch: ${a23Manifest.roundId}`);
  }
  const a23 = [];
  for (const sceneId of A23_SCENE_IDS) {
    const scene = a23Manifest.scenes.find((value) => value.id === sceneId);
    const capture = a23Manifest.captures.find(
      (value) => value.sceneId === sceneId
    );
    if (scene === undefined || capture === undefined) {
      additionalGaps.push(`A23 manifest is missing ${sceneId}`);
      continue;
    }
    if (
      capture.tick !== scene.tick ||
      capture.viewport.width !== 1440 ||
      capture.viewport.height !== 900 ||
      capture.captureDurationMs <= 0
    ) {
      additionalGaps.push(`A23 metadata is incomplete for ${sceneId}`);
      continue;
    }
    const evidence = await inspectPng(
      path.join(A23_ROOT, capture.file),
      capture.sha256
    );
    if (evidence.width !== 1440 || evidence.height !== 900) {
      additionalGaps.push(`A23 dimensions are invalid for ${sceneId}`);
    }
    a23.push({ scene, capture, evidence });
  }

  const motionManifestPath = path.join(MOTION_ROOT, "manifest.json");
  const motionManifest = await readJson<MotionManifest>(motionManifestPath);
  if (
    motionManifest.status !== "complete" ||
    !motionManifest.failClosed ||
    !motionManifest.analysis.emptyTrack.surfaceMotionObserved ||
    !motionManifest.analysis.emptyTrack.pauseFrozen
  ) {
    additionalGaps.push("R5 belt-motion evidence is not complete and fail-closed");
  }
  if (
    JSON.stringify(motionManifest.captureContract.emptyTrackRoi) !==
    JSON.stringify(MOTION_AUDIT_GROUPS[0].roi)
  ) {
    additionalGaps.push("R5 empty-track ROI changed from the audit contract");
  }
  const motionGroups: MotionBoardGroup[] = [];
  const motionSlotFiles: string[] = [];
  for (const group of MOTION_AUDIT_GROUPS) {
    const phaseFrames = motionManifest.media.frames[group.phase];
    if (phaseFrames === undefined) {
      additionalGaps.push(`Missing motion phase: ${group.phase}`);
      continue;
    }
    const frames = [];
    for (const frameIndex of group.frameIndices) {
      const metadata = phaseFrames[frameIndex];
      if (
        metadata === undefined ||
        metadata.index !== frameIndex ||
        metadata.state.capturedAtIso.length === 0
      ) {
        additionalGaps.push(
          `Missing motion frame: ${group.phase}/${frameIndex}`
        );
        continue;
      }
      const frameEvidence = await inspectPng(
        path.join(MOTION_ROOT, metadata.file),
        metadata.sha256
      );
      const analysisCrop = motionManifest.captureContract.canvasOnlyAnalysisCrop;
      if (
        frameEvidence.width !== analysisCrop.width ||
        frameEvidence.height !== analysisCrop.height
      ) {
        additionalGaps.push(
          `Motion frame dimensions are invalid: ${metadata.file}`
        );
      }
      if (
        group.roi.x < 0 ||
        group.roi.y < 0 ||
        group.roi.x + group.roi.width > frameEvidence.width ||
        group.roi.y + group.roi.height > frameEvidence.height
      ) {
        additionalGaps.push(`Motion ROI exceeds frame: ${group.id}`);
      }
      motionSlotFiles.push(metadata.file);
      frames.push({ evidence: frameEvidence, metadata });
    }
    motionGroups.push({
      id: group.id,
      title: group.title,
      roi: group.roi,
      frames,
      tickLabel: motionTickLabel(group.id, motionManifest)
    });
  }

  const styleManifestPath = path.join(STYLE_ROOT, "manifest.json");
  const styleManifest = await readJson<StyleManifest>(styleManifestPath);
  const styleExport = styleManifest.exports.find(
    (value) => value.file === STYLE_FILE
  );
  if (
    styleExport === undefined ||
    styleManifest.productionBoundary.runtimeApproved ||
    styleManifest.productionBoundary.productionApproved ||
    styleManifest.generator.wallClockInputs.length !== 0
  ) {
    additionalGaps.push("Style-frame rejection boundary is incomplete");
  }
  const style = styleExport === undefined
    ? undefined
    : await inspectPng(path.join(STYLE_ROOT, STYLE_FILE), styleExport.sha256);
  if (
    style !== undefined &&
    (style.width !== styleExport?.width || style.height !== styleExport.height)
  ) {
    additionalGaps.push("Style-frame dimensions do not match its manifest");
  }

  const palettePath = path.join(REPOSITORY_ROOT, PALETTE_RELATIVE);
  const paletteSource = await readFile(palettePath, "utf8");
  const runtimePalette = parseDefaultWorldPalette(paletteSource);
  const paletteSourceSha256 = sha256(Buffer.from(paletteSource));
  const directions: DirectionEvidence[] = [];
  if (style !== undefined) {
    directions.push({
      title: "DETERMINISTIC STYLE FRAME R1",
      status: "REJECTED / SUPERSEDED · DO NOT PROMOTE",
      evidence: style,
      metadata:
        `${styleManifest.generator.kind} · Chromium ${styleManifest.generator.chromiumVersion} · ` +
        "tick N/A · time N/A (wallClockInputs=[]; deterministic candidate)"
    });
  }
  const coverage = buildAuditCoverage({
    sceneIds: a23.map((value) => value.scene.id),
    motionSlotFiles,
    directionImageCount: directions.length,
    runtimePaletteRoles: runtimePalette.length,
    additionalGaps
  });
  return {
    coverage,
    a23Manifest,
    a23ManifestEvidence: await inspectFile(a23ManifestPath),
    a23,
    motionManifest,
    motionManifestEvidence: await inspectFile(motionManifestPath),
    motionGroups,
    directions,
    runtimePalette,
    paletteSourceSha256,
    candidatePaletteSha256: candidatePaletteSha256()
  };
}

async function publishCompleteBoard(
  evidence: Awaited<ReturnType<typeof collectEvidence>>
): Promise<void> {
  const parent = path.dirname(OUTPUT_ROOT);
  const staging = path.join(parent, `.${RUNTIME_SYSTEM_AUDIT_ROUND_ID}.staging`);
  await rm(staging, { recursive: true, force: true });
  await mkdir(staging, { recursive: true });
  try {
    const svg = await renderBoardSvg(evidence);
    const boardPath = path.join(staging, RUNTIME_SYSTEM_BOARD_FILE);
    const browser = await chromium.launch({ headless: true });
    let chromiumVersion = "unknown";
    try {
      chromiumVersion = browser.version();
      const page = await browser.newPage({
        viewport: {
          width: RUNTIME_SYSTEM_BOARD_WIDTH,
          height: RUNTIME_SYSTEM_BOARD_HEIGHT
        },
        deviceScaleFactor: 1,
        colorScheme: "light",
        reducedMotion: "reduce"
      });
      await page.setContent(svg, { waitUntil: "load" });
      await page.evaluate(async () => {
        await Promise.all(
          [...document.images].map(async (image) => {
            if (!image.complete) {
              await new Promise<void>((resolve, reject) => {
                image.addEventListener("load", () => resolve(), { once: true });
                image.addEventListener(
                  "error",
                  () => reject(new Error("embedded audit image failed to load")),
                  { once: true }
                );
              });
            }
            await image.decode();
          })
        );
        await document.fonts.ready;
      });
      await page.screenshot({
        path: boardPath,
        type: "png",
        animations: "disabled",
        caret: "hide",
        clip: {
          x: 0,
          y: 0,
          width: RUNTIME_SYSTEM_BOARD_WIDTH,
          height: RUNTIME_SYSTEM_BOARD_HEIGHT
        }
      });
    } finally {
      await browser.close();
    }
    const board = await inspectPng(boardPath);
    if (
      board.width !== RUNTIME_SYSTEM_BOARD_WIDTH ||
      board.height !== RUNTIME_SYSTEM_BOARD_HEIGHT
    ) {
      throw new Error(
        `Board dimensions ${board.width}x${board.height} do not match contract`
      );
    }
    const manifest = {
      schemaVersion: 1,
      roundId: RUNTIME_SYSTEM_AUDIT_ROUND_ID,
      evidenceType: "runtime-system-visual-reset-audit-board",
      status: "complete",
      failClosed: true,
      renderer: {
        kind: "deterministic-inline-svg-plus-playwright-raster",
        chromiumVersion,
        viewport: {
          width: RUNTIME_SYSTEM_BOARD_WIDTH,
          height: RUNTIME_SYSTEM_BOARD_HEIGHT,
          deviceScaleFactor: 1
        },
        wallClockInputs: []
      },
      productionBoundary: {
        qaOnly: true,
        runtimeModified: false,
        assetSourceModified: false,
        candidatePaletteApproved: false,
        rejectedDirectionImagesPromotable: false
      },
      coverage: evidence.coverage,
      sources: {
        a23: {
          manifest: relative(evidence.a23ManifestEvidence.absolutePath),
          manifestSha256: evidence.a23ManifestEvidence.sha256,
          build: evidence.a23Manifest.build,
          captures: evidence.a23.map(({ scene, capture, evidence: item }) => ({
            sceneId: scene.id,
            source: item.relativePath,
            sha256: item.sha256,
            dimensions: { width: item.width, height: item.height },
            seed: scene.seed,
            tick: capture.tick,
            captureDurationMs: capture.captureDurationMs
          }))
        },
        beltMotion: {
          manifest: relative(evidence.motionManifestEvidence.absolutePath),
          manifestSha256: evidence.motionManifestEvidence.sha256,
          build: evidence.motionManifest.build,
          fixture: evidence.motionManifest.fixture,
          groups: evidence.motionGroups.map((group) => ({
            id: group.id,
            roi: group.roi,
            tickLabel: group.tickLabel,
            frames: group.frames.map(({ evidence: item, metadata }) => ({
              source: item.relativePath,
              sha256: item.sha256,
              targetElapsedMs: metadata.targetElapsedMs,
              actualElapsedMs: metadata.actualElapsedMs,
              capturedAtIso: metadata.state.capturedAtIso
            }))
          }))
        },
        rejectedDirections: evidence.directions.map((direction) => ({
          title: direction.title,
          status: direction.status,
          source: direction.evidence.relativePath,
          sha256: direction.evidence.sha256,
          dimensions: {
            width: direction.evidence.width,
            height: direction.evidence.height
          },
          metadata: direction.metadata
        })),
        palettes: {
          runtime: {
            source: PALETTE_RELATIVE,
            sourceSha256: evidence.paletteSourceSha256,
            roles: evidence.runtimePalette
          },
          auditOnlyCandidate: {
            approved: false,
            sha256: evidence.candidatePaletteSha256,
            roles: AUDIT_ONLY_CANDIDATE_PALETTE
          }
        }
      },
      output: {
        file: RUNTIME_SYSTEM_BOARD_FILE,
        width: board.width,
        height: board.height,
        bytes: board.bytes,
        sha256: board.sha256
      },
      gaps: []
    };
    await writeFile(
      path.join(staging, "runtime-system-board-manifest.json"),
      `${JSON.stringify(manifest, null, 2)}\n`
    );
    await writeFile(
      path.join(staging, "coverage.json"),
      `${JSON.stringify(evidence.coverage, null, 2)}\n`
    );
    await writeFile(path.join(staging, "render-failures.json"), "[]\n");
    const ledgerFiles = [
      RUNTIME_SYSTEM_BOARD_FILE,
      "runtime-system-board-manifest.json",
      "coverage.json",
      "render-failures.json"
    ];
    const ledger = [];
    for (const file of ledgerFiles) {
      const inspected = await inspectFile(path.join(staging, file));
      ledger.push(`${inspected.sha256}  ${file}`);
    }
    await writeFile(path.join(staging, "SHA256SUMS.txt"), `${ledger.join("\n")}\n`);
    await rm(OUTPUT_ROOT, { recursive: true, force: true });
    await rename(staging, OUTPUT_ROOT);
  } catch (error) {
    await rm(staging, { recursive: true, force: true });
    throw error;
  }
}

async function publishFailure(message: string): Promise<void> {
  await rm(OUTPUT_ROOT, { recursive: true, force: true });
  await mkdir(OUTPUT_ROOT, { recursive: true });
  await writeFile(
    path.join(OUTPUT_ROOT, "runtime-system-board-failure.json"),
    `${JSON.stringify({
      schemaVersion: 1,
      roundId: RUNTIME_SYSTEM_AUDIT_ROUND_ID,
      status: "blocked",
      failClosed: true,
      boardPublished: false,
      error: message
    }, null, 2)}\n`
  );
}

async function renderBoardSvg(
  evidence: Awaited<ReturnType<typeof collectEvidence>>
): Promise<string> {
  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${RUNTIME_SYSTEM_BOARD_WIDTH}" height="${RUNTIME_SYSTEM_BOARD_HEIGHT}" viewBox="0 0 ${RUNTIME_SYSTEM_BOARD_WIDTH} ${RUNTIME_SYSTEM_BOARD_HEIGHT}">`,
    `<rect width="100%" height="100%" fill="#e9e7e1"/>`,
    `<style>text{font-family:Arial,Helvetica,sans-serif}.mono{font-family:Menlo,Monaco,monospace}</style>`,
    `<rect x="0" y="0" width="4096" height="270" fill="#1c2228"/>`,
    text(96, 92, "EPOCH FOUNDRY · RUNTIME SYSTEM AUDIT", 62, "#ffffff", 800),
    text(96, 148, "QA ONLY · current runtime truth, temporal evidence, rejected directions, and palette reset", 28, "#cdd5dd", 500),
    text(96, 206, `coverage ${evidence.coverage.coveredA23Scenes}/${evidence.coverage.requiredA23Scenes} scenes · ${evidence.coverage.coveredMotionSlots}/${evidence.coverage.requiredMotionSlots} motion slots · gaps ${evidence.coverage.gaps.length}`, 25, "#7ee2da", 700),
    badge(3260, 72, 740, 86, "CURRENT GRAY-GREEN DIRECTION: REJECTED", "#d73d32")
  );

  section(parts, 320, "01 · A23 CURRENT RUNTIME TRUTH", "technical capture retained · visual direction rejected");
  const cardWidth = 1928;
  const cardHeight = 1420;
  const imageWidth = 1880;
  const imageHeight = 1175;
  for (const [index, item] of evidence.a23.entries()) {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = 96 + column * 1976;
    const y = 455 + row * 1450;
    parts.push(
      `<rect x="${x}" y="${y}" width="${cardWidth}" height="${cardHeight}" rx="18" fill="#f8f6f0" stroke="#bcc1c3" stroke-width="3"/>`,
      text(x + 28, y + 50, `${String(index + 1).padStart(2, "0")} · ${item.scene.id.toUpperCase()} · ${item.scene.title}`, 31, "#20262b", 800),
      badge(x + cardWidth - 520, y + 17, 490, 48, "RUNTIME · DIRECTION REJECTED", "#b83730"),
      await placedImage(item.evidence, x + 24, y + 82, imageWidth, imageHeight),
      text(x + 28, y + 1290, `source: ${item.evidence.relativePath}`, 18, "#343c42", 500, "mono"),
      text(x + 28, y + 1324, `sha256: ${item.evidence.sha256}`, 17, "#485158", 500, "mono"),
      text(x + 28, y + 1360, `build ${evidence.a23Manifest.build.contentVersion} / ${evidence.a23Manifest.build.worldRenderer} · seed ${item.scene.seed} · tick ${item.capture.tick} · time ${item.capture.captureDurationMs.toFixed(2)} ms capture`, 20, "#343c42", 600)
    );
  }

  section(parts, 4830, "02 · BELT MOTION · FIXED-ROI MULTI-FRAME PROOF", "still board summarizes temporal evidence; raw WebM remains authoritative");
  for (const [groupIndex, group] of evidence.motionGroups.entries()) {
    const y = 4965 + groupIndex * 510;
    parts.push(
      `<rect x="96" y="${y}" width="3904" height="474" rx="18" fill="#f8f6f0" stroke="#bcc1c3" stroke-width="3"/>`,
      text(2460, y + 54, group.title, 30, "#20262b", 800),
      text(2460, y + 96, `ROI x${group.roi.x} y${group.roi.y} ${group.roi.width}×${group.roi.height} · ${group.tickLabel}`, 21, "#4c565d", 600),
      text(2460, y + 142, `build ${evidence.motionManifest.build.contentVersion} · entry ${evidence.motionManifest.build.entrypointSha256}`, 16, "#4c565d", 500, "mono"),
      text(2460, y + 190, motionVerdict(group.id), 23, motionVerdictColor(group.id), 700),
      text(2460, y + 236, `fixture ${evidence.motionManifest.fixture.id} · seed ${evidence.motionManifest.fixture.seed} · installed tick ${evidence.motionManifest.fixture.installedTick}`, 20, "#4c565d", 600),
      text(2460, y + 292, `source manifest: ${relative(evidence.motionManifestEvidence.absolutePath)}`, 18, "#4c565d", 500, "mono"),
      text(2460, y + 328, `sha256: ${evidence.motionManifestEvidence.sha256}`, 17, "#4c565d", 500, "mono"),
      text(2460, y + 390, "Boundary: evidence proves sampled change/freeze; it does not prove commercial smoothness or 60 FPS.", 20, "#873f35", 700)
    );
    for (const [frameIndex, frame] of group.frames.entries()) {
      const x = 126 + frameIndex * 764;
      parts.push(
        await placedCrop(
          frame.evidence,
          group.roi,
          x,
          y + 30,
          716,
          390,
          `motion-${group.id}-${frameIndex}`
        ),
        `<rect x="${x}" y="${y + 350}" width="716" height="70" fill="#10171dcc"/>`,
        text(x + 14, y + 376, `target ${formatMs(frame.metadata.targetElapsedMs)} · actual ${formatMs(frame.metadata.actualElapsedMs)}`, 16, "#ffffff", 700),
        text(x + 14, y + 404, frame.evidence.sha256, 13, "#c9d4da", 500, "mono")
      );
    }
  }

  section(parts, 7040, "03 · REJECTED / SUPERSEDED DIRECTION IMAGES", "shown for diagnosis only · never treat these pixels as Runtime adoption");
  for (const [index, direction] of evidence.directions.entries()) {
    const x = 96 + index * 1976;
    const y = 7175;
    parts.push(
      `<rect x="${x}" y="${y}" width="1928" height="1235" rx="18" fill="#f8f6f0" stroke="#b83730" stroke-width="5"/>`,
      text(x + 28, y + 52, direction.title, 30, "#20262b", 800),
      await placedImage(direction.evidence, x + 24, y + 82, 1880, 1058),
      `<rect x="${x + 24}" y="${y + 476}" width="1880" height="142" fill="#a92323dd"/>`,
      text(x + 964, y + 535, direction.status, 38, "#ffffff", 900, undefined, "middle"),
      text(x + 964, y + 582, "GRAY-GREEN / HYPER-REAL DIRECTION IS NOT THE NEW TARGET", 23, "#ffe5df", 800, undefined, "middle"),
      text(x + 28, y + 1155, `source: ${direction.evidence.relativePath}`, 16, "#343c42", 500, "mono"),
      text(x + 28, y + 1185, `sha256: ${direction.evidence.sha256}`, 15, "#485158", 500, "mono"),
      text(x + 28, y + 1216, direction.metadata, 15, "#343c42", 600)
    );
  }

  section(parts, 8470, "04 · PALETTE RESET", "Runtime truth versus audit-only bright kinetic precision-foundry candidate");
  palettePanel(
    parts,
    96,
    8605,
    1928,
    1110,
    "CURRENT RUNTIME PALETTE · REPLACE",
    "#b83730",
    evidence.runtimePalette,
    PALETTE_RELATIVE,
    evidence.paletteSourceSha256,
    6
  );
  palettePanel(
    parts,
    2072,
    8605,
    1928,
    1110,
    "AUDIT-ONLY CANDIDATE · NOT APPROVED",
    "#2d75d6",
    AUDIT_ONLY_CANDIDATE_PALETTE,
    "tools/visual-qa/runtime-system-audit-model.ts",
    evidence.candidatePaletteSha256,
    4
  );
  parts.push(
    text(96, 9786, "Fail-closed contract: missing image, mismatched hash/dimensions, absent build/tick/time metadata, or incomplete motion slots prevents board publication.", 22, "#30383e", 700),
    text(4000, 9786, RUNTIME_SYSTEM_AUDIT_ROUND_ID, 20, "#59636a", 600, "mono", "end"),
    "</svg>"
  );
  return parts.join("");
}

function section(parts: string[], y: number, title: string, subtitle: string): void {
  parts.push(
    `<rect x="0" y="${y}" width="4096" height="110" fill="#30383e"/>`,
    text(96, y + 55, title, 38, "#ffffff", 800),
    text(4000, y + 55, subtitle, 23, "#c9d2d8", 500, undefined, "end")
  );
}

function palettePanel(
  parts: string[],
  x: number,
  y: number,
  width: number,
  height: number,
  title: string,
  accent: string,
  palette: readonly RuntimePaletteEntry[],
  source: string,
  sourceHash: string,
  columns: number
): void {
  parts.push(
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="18" fill="#f8f6f0" stroke="${accent}" stroke-width="4"/>`,
    text(x + 28, y + 54, title, 29, "#20262b", 800),
    text(x + 28, y + 92, `source: ${source}`, 16, "#4c565d", 500, "mono"),
    text(x + 28, y + 122, `sha256: ${sourceHash}`, 15, "#4c565d", 500, "mono"),
    text(x + 28, y + 153, "build / tick / time: N/A · definition source, not a temporal capture", 15, "#4c565d", 600)
  );
  const gap = 14;
  const innerWidth = width - 56;
  const cellWidth = (innerWidth - gap * (columns - 1)) / columns;
  const rows = Math.ceil(palette.length / columns);
  const cellHeight = Math.min(126, (height - 210 - gap * (rows - 1)) / rows);
  for (const [index, entry] of palette.entries()) {
    const column = index % columns;
    const row = Math.floor(index / columns);
    const cellX = x + 28 + column * (cellWidth + gap);
    const cellY = y + 190 + row * (cellHeight + gap);
    parts.push(
      `<rect x="${cellX}" y="${cellY}" width="${cellWidth}" height="${cellHeight}" rx="10" fill="${entry.value}" stroke="#1d252b" stroke-width="2"/>`,
      `<rect x="${cellX}" y="${cellY + cellHeight - 46}" width="${cellWidth}" height="46" fill="#10171dcc"/>`,
      text(cellX + 10, cellY + cellHeight - 25, entry.role, 14, "#ffffff", 700),
      text(cellX + cellWidth - 10, cellY + cellHeight - 25, entry.value, 13, "#dbe5eb", 600, "mono", "end")
    );
  }
}

async function placedImage(
  evidence: PngEvidence,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<string> {
  const uri = await dataUri(evidence.absolutePath);
  return `<image href="${uri}" x="${x}" y="${y}" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice"/>`;
}

async function placedCrop(
  evidence: PngEvidence,
  roi: { readonly x: number; readonly y: number; readonly width: number; readonly height: number },
  x: number,
  y: number,
  width: number,
  height: number,
  id: string
): Promise<string> {
  const uri = await dataUri(evidence.absolutePath);
  const scale = Math.min(width / roi.width, height / roi.height);
  const imageX = x - roi.x * scale + (width - roi.width * scale) / 2;
  const imageY = y - roi.y * scale + (height - roi.height * scale) / 2;
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="#20282d"/>` +
    `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10"/></clipPath></defs>` +
    `<g clip-path="url(#${id})"><image href="${uri}" x="${imageX}" y="${imageY}" width="${evidence.width * scale}" height="${evidence.height * scale}" preserveAspectRatio="none" image-rendering="auto"/></g>` +
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="10" fill="none" stroke="#68747b" stroke-width="3"/>`;
}

function text(
  x: number,
  y: number,
  value: string,
  size: number,
  fill: string,
  weight: number,
  className?: string,
  anchor: "start" | "middle" | "end" = "start"
): string {
  const classAttribute = className === undefined ? "" : ` class="${className}"`;
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" dominant-baseline="middle"${classAttribute}>${escapeXml(value)}</text>`;
}

function badge(
  x: number,
  y: number,
  width: number,
  height: number,
  value: string,
  fill: string
): string {
  return `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}" fill="${fill}"/>` +
    text(x + width / 2, y + height / 2 + 1, value, 20, "#ffffff", 800, undefined, "middle");
}

function motionVerdict(id: string): string {
  if (id === "paused") return "SAMPLED RESULT: frozen correctly (same full-frame hash)";
  if (id === "corner") return "SAMPLED RESULT: turn traversal exists; perceptual polish remains unproven";
  return "SAMPLED RESULT: pixel change observed; motion salience remains too weak";
}

function motionVerdictColor(id: string): string {
  return id === "paused" ? "#27835f" : "#b55b25";
}

function motionTickLabel(id: string, manifest: MotionManifest): string {
  if (id === "normal" || id === "corner") {
    return `tick ${manifest.checkpoints.normalStartTick.tick}→${manifest.checkpoints.normalEndTick.tick}`;
  }
  if (id === "paused") {
    return `tick ${manifest.checkpoints.pausedEndTick.tick} stable`;
  }
  return `tick ${manifest.checkpoints.pausedEndTick.tick}→${manifest.checkpoints.resumedEndTick.tick}`;
}

function formatMs(value: number): string {
  return `${Math.round(value)} ms`;
}

async function inspectPng(
  absolutePath: string,
  expectedSha256?: string
): Promise<PngEvidence> {
  const buffer = await readFile(absolutePath);
  if (
    buffer.length < 24 ||
    buffer.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a"
  ) {
    throw new Error(`Not a PNG: ${relative(absolutePath)}`);
  }
  const result = {
    absolutePath,
    relativePath: relative(absolutePath),
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
    bytes: buffer.length,
    sha256: sha256(buffer),
    expectedSha256: expectedSha256 ?? sha256(buffer)
  };
  if (
    expectedSha256 !== undefined &&
    result.sha256 !== expectedSha256
  ) {
    throw new Error(
      `Hash mismatch for ${result.relativePath}: ${result.sha256} != ${expectedSha256}`
    );
  }
  return result;
}

async function inspectFile(absolutePath: string) {
  const buffer = await readFile(absolutePath);
  return {
    absolutePath,
    bytes: buffer.length,
    sha256: sha256(buffer)
  };
}

async function dataUri(absolutePath: string): Promise<string> {
  return `data:image/png;base64,${(await readFile(absolutePath)).toString("base64")}`;
}

function sha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

function relative(absolutePath: string): string {
  return path.relative(REPOSITORY_ROOT, absolutePath).split(path.sep).join("/");
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

async function readJson<T>(absolutePath: string): Promise<T> {
  return JSON.parse(await readFile(absolutePath, "utf8")) as T;
}

await main();
