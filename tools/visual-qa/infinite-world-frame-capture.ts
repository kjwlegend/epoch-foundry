import type { Page } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  assertInfiniteWorldBrowserAuthority,
  captureIsolatedWorldCrop
} from "./infinite-world-browser-authority";
import type {
  CapturedInfiniteWorldFrame,
  InfiniteWorldCapturePaths,
  InfiniteWorldComparisonRecord,
  InfiniteWorldFramePhase
} from "./infinite-world-capture-record";
import { comparePngRasters } from "./infinite-world-raster-diff";
import {
  commonWorldRasterClip,
  type InfiniteWorldSeamPlan,
  type OracleCameraCell
} from "./infinite-world-seam-plan";
import type { VisualSceneFixture } from "./visual-scenarios";

export async function captureInfiniteWorldFrame(
  page: Page,
  fixture: VisualSceneFixture,
  plan: InfiniteWorldSeamPlan,
  phase: InfiniteWorldFramePhase,
  camera: OracleCameraCell,
  paths: InfiniteWorldCapturePaths
): Promise<CapturedInfiniteWorldFrame> {
  const before = await assertInfiniteWorldBrowserAuthority(
    page,
    camera,
    plan.zoom,
    fixture.tick
  );
  const clip = commonWorldRasterClip(
    plan,
    camera,
    before.canvas
  );
  const filename = `${plan.id}--${phase}.png`;
  const absolutePath = path.join(paths.captureRoot, filename);
  const png = await captureIsolatedWorldCrop(
    page,
    clip,
    absolutePath
  );
  const after = await assertInfiniteWorldBrowserAuthority(
    page,
    camera,
    plan.zoom,
    fixture.tick
  );
  if (JSON.stringify(before) !== JSON.stringify(after)) {
    throw new Error(
      `${plan.id}/${phase} authority changed across screenshot`
    );
  }
  return {
    record: {
      phase,
      camera,
      file: path.relative(paths.outputRoot, absolutePath),
      pngSha256: sha256(png),
      byteLength: png.byteLength,
      clip,
      authority: before,
      authorityStableAcrossCapture: true
    },
    png
  };
}

export async function compareInfiniteWorldFrames(
  analysisPage: Page,
  plan: InfiniteWorldSeamPlan,
  kind: InfiniteWorldComparisonRecord["kind"],
  left: CapturedInfiniteWorldFrame,
  right: CapturedInfiniteWorldFrame,
  paths: InfiniteWorldCapturePaths
): Promise<InfiniteWorldComparisonRecord> {
  const compared = await comparePngRasters(
    analysisPage,
    left.png,
    right.png
  );
  const { diffPngBase64, ...result } = compared;
  let diffFile: string | null = null;
  let diffPngSha256: string | null = null;
  if (diffPngBase64) {
    const filename = `${plan.id}--${kind}--diff.png`;
    const absolutePath = path.join(paths.diffRoot, filename);
    const bytes = Buffer.from(diffPngBase64, "base64");
    await writeFile(absolutePath, bytes);
    diffFile = path.relative(paths.outputRoot, absolutePath);
    diffPngSha256 = sha256(bytes);
  }
  return {
    id: `${plan.id}--${kind}`,
    kind,
    leftPhase: left.record.phase,
    rightPhase: right.record.phase,
    passed:
      result.exactRgbaMatch &&
      result.left.informative &&
      result.right.informative,
    result,
    diffFile,
    diffPngSha256
  };
}

export function requiredInfiniteWorldFrame(
  frames: readonly CapturedInfiniteWorldFrame[],
  phase: InfiniteWorldFramePhase
): CapturedInfiniteWorldFrame {
  const frame = frames.find(
    (candidate) => candidate.record.phase === phase
  );
  if (!frame) {
    throw new Error(`Missing infinite-world ${phase} frame`);
  }
  return frame;
}

export async function captureInfiniteWorldDiagnostic(
  page: Page,
  planId: string,
  paths: InfiniteWorldCapturePaths
): Promise<string | null> {
  try {
    await mkdir(paths.diagnosticRoot, { recursive: true });
    const absolutePath = path.join(
      paths.diagnosticRoot,
      `${planId}--failure.png`
    );
    await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      scale: "css"
    });
    await readFile(absolutePath);
    return path.relative(paths.outputRoot, absolutePath);
  } catch {
    return null;
  }
}

function sha256(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}
