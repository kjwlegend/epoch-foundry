import { afterEach, describe, expect, it, vi } from "vitest";
import type { Texture } from "pixi.js";
import { disposeWorldRendererTextures } from "../src/presentation/renderer/world-renderer-asset-lifetime";

function fakeTexture(
  source: {
    label: string;
    destroyed: boolean;
    destroy: ReturnType<typeof vi.fn>;
  },
  destroy: ReturnType<typeof vi.fn> = vi.fn()
): Texture {
  return {
    destroyed: false,
    source,
    destroy
  } as unknown as Texture;
}

describe("world renderer asset lifetime", () => {
  afterEach(() => vi.restoreAllMocks());

  it("deduplicates decoded sources and revokes renderer-owned Blob URLs", () => {
    const revoke = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const source = {
      label: "blob:world-renderer-atlas",
      destroyed: false,
      destroy: vi.fn()
    };
    const firstDestroy = vi.fn();
    const secondDestroy = vi.fn();

    disposeWorldRendererTextures([
      fakeTexture(source, firstDestroy),
      fakeTexture(source, secondDestroy)
    ]);

    expect(firstDestroy).toHaveBeenCalledOnce();
    expect(secondDestroy).toHaveBeenCalledOnce();
    expect(source.destroy).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledOnce();
    expect(revoke).toHaveBeenCalledWith("blob:world-renderer-atlas");
  });

  it("continues releasing later resources after a broken texture", () => {
    const firstSource = {
      label: "",
      destroyed: false,
      destroy: vi.fn(() => {
        throw new Error("broken source");
      })
    };
    const secondSource = {
      label: "",
      destroyed: false,
      destroy: vi.fn()
    };
    const secondDestroy = vi.fn();

    expect(() =>
      disposeWorldRendererTextures([
        fakeTexture(firstSource, vi.fn(() => {
          throw new Error("broken texture");
        })),
        fakeTexture(secondSource, secondDestroy)
      ])
    ).not.toThrow();

    expect(secondDestroy).toHaveBeenCalledOnce();
    expect(firstSource.destroy).toHaveBeenCalledOnce();
    expect(secondSource.destroy).toHaveBeenCalledOnce();
  });
});
