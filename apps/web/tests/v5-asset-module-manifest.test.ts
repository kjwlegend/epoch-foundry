import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import {
  loadV5AssetModuleAssets,
  V5_ASSET_MODULE_MANIFEST_URL
} from "../src/ui/assets/v5-asset-module-manifest";

describe("V5 Asset module manifest loader", () => {
  it("fails closed before following references when manifest bytes drift", async () => {
    const bytes = readFileSync("assets/manifests/v5-civilization-chronicle-asset-module-v1.json");
    const drifted = new Uint8Array(bytes.length + 1);
    drifted.set(bytes);
    const fetchImpl = vi.fn(async () => new Response(drifted));
    await expect(loadV5AssetModuleAssets(1, fetchImpl as typeof fetch))
      .rejects.toThrow("Asset manifest hash mismatch");
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("loads the exact authorized manifest, frame data and chosen density atlas", async () => {
    const frameData = JSON.parse(readFileSync(
      "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1/frame-data.json",
      "utf8"
    )) as { readonly frames: readonly {
      readonly densities: Record<string, { readonly path: string }>
    }[] };
    const pathByUrl = new Map([
      [V5_ASSET_MODULE_MANIFEST_URL,
        "assets/manifests/v5-civilization-chronicle-asset-module-v1.json"],
      ["/assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1/frame-data.json",
        "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1/frame-data.json"],
      ["/assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1/body@2x.png",
        "assets/generated/atlases/atlas.ui.v5-civilization-chronicle-asset-module-v1/body@2x.png"],
      ...frameData.frames.map((frame) => {
        const twoX = frame.densities["2x"];
        if (!twoX) throw new Error("2x fixture is missing");
        return [`/${twoX.path}`, twoX.path] as const;
      })
    ]);
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:asset");
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const path = pathByUrl.get(String(url));
      return path ? new Response(readFileSync(path)) : new Response(null, { status: 404 });
    });
    const assets = await loadV5AssetModuleAssets(2, fetchImpl as typeof fetch);
    expect(assets.density).toBe(2);
    expect(assets.cssVariables["--asset-frame-modal-image"]).toContain("blob:asset");
    expect(assets.cssVariables["--asset-frame-modal-slice"]).toBe("40 40 40 40");
    expect(assets.frameIds.size).toBe(50);
    expect(Object.keys(assets.cssVariables).length).toBeGreaterThan(120);
    expect(fetchImpl).toHaveBeenCalledTimes(53);
    createObjectURL.mockRestore();
  });
});
