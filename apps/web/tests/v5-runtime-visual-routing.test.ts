import { CONTENT_CATALOG } from "@fluxloom/content";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createWorldRenderer } from "../src/presentation/renderer/world-renderer-factory";

const doubles = vi.hoisted(() => ({
  rendererCreate: vi.fn(),
  loadV5Visuals: vi.fn(),
  loadConveyor: vi.fn(),
  loadPalisade: vi.fn(),
  loadCurrentVisuals: vi.fn(),
  loadHeadquartersGate: vi.fn(),
  createMaterialAssets: vi.fn()
}));

vi.mock("../src/presentation/renderer/world-renderer", () => ({
  WorldRenderer: { create: doubles.rendererCreate }
}));

vi.mock("../src/presentation/renderer/v5-runtime-visual-manifest", () => ({
  loadV5RuntimeVisualAssets: doubles.loadV5Visuals
}));

vi.mock("../src/presentation/renderer/v5-conveyor-runtime-manifest", () => ({
  loadV5ConveyorRuntimeAssets: doubles.loadConveyor
}));

vi.mock("../src/presentation/renderer/v5-palisade-fence-runtime-manifest", () => ({
  loadV5PalisadeFenceRuntimeAssets: doubles.loadPalisade
}));

vi.mock("../src/presentation/renderer/v5-current-player-visuals", () => ({
  loadCurrentPlayerVisualAssets: doubles.loadCurrentVisuals,
  resetCurrentPlayerVisualAssetsCache: vi.fn()
}));

vi.mock("../src/presentation/renderer/v5-headquarters-input-gate-manifest", () => ({
  loadV5HeadquartersInputGateAsset: doubles.loadHeadquartersGate
}));

vi.mock("../src/presentation/renderer/material-item-loader", () => ({
  createPublishedMaterialItemWorldAssets: doubles.createMaterialAssets
}));

const HOST = {} as HTMLElement;
const RENDER_SURFACE = { id: "render-surface" };
const V5_VISUAL_ASSETS = {
  id: "v5-runtime-visuals-v1",
  assets: new Map()
};
const CONVEYOR_ASSETS = {
  id: "v5-conveyor-runtime-v1",
  assetsByStableId: new Map()
};
const PALISADE_ASSETS = {
  assetsByConnectionMask: new Map(),
  assetsByStableId: new Map(),
  resolve: vi.fn().mockReturnValue(null)
};
const MATERIAL_ASSETS = { id: "material-world-assets-v1" };
const CURRENT_VISUALS = {
  id: "v5-current-player-visuals-v1",
  resourceNodes: new Map(),
  nodeIconsByResourceNodeId: new Map(),
  smallIconsByAssetId: new Map(),
  worldItemsByItemId: new Map(),
  buildingsById: new Map(),
  buildingCompactIconsByBuildingId: new Map()
};
const HEADQUARTERS_GATE = {
  id: "v5-headquarters-input-gate-v1",
  texture: undefined
};

describe("V5 runtime visual routing contract", () => {
  beforeEach(() => {
    doubles.rendererCreate.mockReset().mockResolvedValue(RENDER_SURFACE);
    doubles.loadV5Visuals
      .mockReset()
      .mockResolvedValue(V5_VISUAL_ASSETS);
    doubles.loadConveyor
      .mockReset()
      .mockResolvedValue(CONVEYOR_ASSETS);
    doubles.loadPalisade
      .mockReset()
      .mockResolvedValue(PALISADE_ASSETS);
    doubles.loadCurrentVisuals
      .mockReset()
      .mockResolvedValue(CURRENT_VISUALS);
    doubles.loadHeadquartersGate
      .mockReset()
      .mockResolvedValue(HEADQUARTERS_GATE);
    doubles.createMaterialAssets
      .mockReset()
      .mockReturnValue(MATERIAL_ASSETS);
    browserAt("/play", "");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("loads only the approved V5 manifest on ordinary /play", async () => {
    const dataset = browserAt("/play", "");
    const progress = vi.fn();

    await createWorldRenderer(
      HOST,
      CONTENT_CATALOG,
      "continuous-v1",
      progress
    );

    expect(doubles.loadV5Visuals).toHaveBeenCalledOnce();
    expect(doubles.loadConveyor).toHaveBeenCalledOnce();
    expect(doubles.loadPalisade).toHaveBeenCalledOnce();
    expect(doubles.createMaterialAssets).toHaveBeenCalledWith(
      CURRENT_VISUALS,
      V5_VISUAL_ASSETS
    );
    expect(doubles.rendererCreate).toHaveBeenCalledWith(
      HOST,
      V5_VISUAL_ASSETS,
      HEADQUARTERS_GATE,
      CURRENT_VISUALS,
      PALISADE_ASSETS,
      CONTENT_CATALOG,
      "continuous-v1",
      MATERIAL_ASSETS,
      CONVEYOR_ASSETS,
      null,
      expect.any(Function)
    );
    expect(progress).toHaveBeenLastCalledWith({
      completedWeight: 100,
      totalWeight: 100,
      completedTaskId: expect.any(String)
    });
    expect(dataset.v5VisualManifest).toBe("ready");
    expect(dataset.v5ConveyorManifest).toBe("ready");
    expect(dataset.v5CurrentPlayerVisuals).toBe("ready");
    expect(dataset.machineCompletionArt).toBeUndefined();
    expect(dataset.worldSurfaceArt).toBeUndefined();

    const release = doubles.rendererCreate.mock.calls[0]?.[10];
    if (typeof release === "function") release();
  });

  it("fails closed when the V5 manifest cannot load", async () => {
    const dataset = browserAt("/play", "");
    const failure = new Error("manifest request failed");
    doubles.loadV5Visuals.mockRejectedValueOnce(failure);

    await expect(
      createWorldRenderer(
        HOST,
        CONTENT_CATALOG,
        "continuous-v1"
      )
    ).rejects.toThrow("manifest request failed");
    expect(doubles.rendererCreate).not.toHaveBeenCalled();
    expect(dataset.v5VisualManifest).toBe("error");
    expect(dataset.v5ConveyorManifest).toBe("error");
    expect(dataset.v5VisualManifestError).toBe(
      "manifest request failed"
    );
  });
});

function browserAt(pathname: string, search: string): Record<string, string | undefined> {
  const dataset: Record<string, string | undefined> = {};
  vi.stubGlobal("window", { location: { pathname, search } });
  vi.stubGlobal("document", { documentElement: { dataset } });
  return dataset;
}
