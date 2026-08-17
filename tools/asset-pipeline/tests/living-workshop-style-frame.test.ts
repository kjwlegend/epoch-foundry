import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildLivingWorkshopStyleFrame } from "../living-workshop-style-frame/build";
import { renderStyleFrameSvg } from "../living-workshop-style-frame/render-style-frame";
import { renderStyleFrameContactSheetSvg } from "../living-workshop-style-frame/render-style-frame-contact-sheet";
import {
  CONTACT_SHEET_HEIGHT,
  CONTACT_SHEET_WIDTH,
  REQUIRED_SCENE_ROLES,
  STYLE_FRAME_HEIGHT,
  STYLE_FRAME_WIDTH
} from "../living-workshop-style-frame/style-frame-spec";
import {
  validateContactSheetSvg,
  validateStyleFrameSvg
} from "../living-workshop-style-frame/style-frame-validation";

describe("living material workshop style-frame", () => {
  let temporaryRoot = "";
  let outputRoot = "";
  let firstBuild = new Map<string, Buffer>();

  beforeAll(async () => {
    temporaryRoot = await mkdtemp(path.join(os.tmpdir(), "fluxloom-style-frame-"));
    outputRoot = path.join(temporaryRoot, "candidate");
    await buildLivingWorkshopStyleFrame({ outputRoot });
    firstBuild = await collectFiles(outputRoot);
    await buildLivingWorkshopStyleFrame({ outputRoot });
  }, 40_000);

  afterAll(async () => {
    if (temporaryRoot) await rm(temporaryRoot, { recursive: true, force: true });
  });

  it("renders every required world, production, feedback, and HUD role", () => {
    const svg = renderStyleFrameSvg();
    expect(() => validateStyleFrameSvg(svg)).not.toThrow();
    for (const role of REQUIRED_SCENE_ROLES) {
      expect(svg).toContain(`data-scene-role="${role}"`);
    }
    expect(svg).toContain(`width="${STYLE_FRAME_WIDTH}"`);
    expect(svg).toContain(`height="${STYLE_FRAME_HEIGHT}"`);
  });

  it("renders a complete frame and six labeled evidence crops", () => {
    const svg = renderStyleFrameContactSheetSvg();
    expect(() => validateContactSheetSvg(svg)).not.toThrow();
    expect(svg).toContain(`width="${CONTACT_SHEET_WIDTH}"`);
    expect(svg).toContain(`height="${CONTACT_SHEET_HEIGHT}"`);
  });

  it("publishes a byte-identical candidate set on consecutive builds", async () => {
    const secondBuild = await collectFiles(outputRoot);
    expect([...secondBuild.keys()]).toEqual([...firstBuild.keys()]);
    for (const [file, bytes] of firstBuild) {
      expect(secondBuild.get(file)?.equals(bytes), file).toBe(true);
    }
  });

  it("records a fail-closed non-production boundary and exact canvas sizes", async () => {
    const manifest = JSON.parse(
      await readFile(path.join(outputRoot, "manifest.json"), "utf8")
    ) as {
      productionBoundary: Record<string, unknown>;
      canvas: Record<string, { width: number; height: number }>;
      exports: readonly { file: string; sha256: string }[];
    };
    expect(manifest.productionBoundary).toMatchObject({
      runtimeApproved: false,
      productionApproved: false,
      atlasApproved: false,
      humanApproved: false,
      aaaCertified: false,
      gameplayAuthority: false
    });
    expect(manifest.canvas.main).toMatchObject({ width: 3840, height: 2160 });
    expect(manifest.canvas.contactSheet).toMatchObject({ width: 4096, height: 3072 });
    expect(manifest.exports).toHaveLength(4);
    for (const entry of manifest.exports) expect(entry.sha256).toMatch(/^[a-f0-9]{64}$/);
  });
});

async function collectFiles(root: string): Promise<Map<string, Buffer>> {
  const result = new Map<string, Buffer>();
  const names = await readdir(root);
  names.sort();
  for (const name of names) result.set(name, await readFile(path.join(root, name)));
  return result;
}
