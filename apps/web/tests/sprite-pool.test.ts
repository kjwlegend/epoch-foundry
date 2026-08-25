import { describe, expect, it } from "vitest";
import { Texture } from "pixi.js";
import { SpritePool } from "../src/presentation/renderer/sprite-pool";

describe("SpritePool", () => {
  it("reuses released sprites and resets presentation state", () => {
    const pool = new SpritePool(2);
    const first = pool.acquire(Texture.EMPTY);
    first.alpha = 0.2;
    first.tint = 0x123456;
    first.position.set(41, 19);
    first.label = "stale";
    pool.release(first);

    const reused = pool.acquire(Texture.WHITE);
    expect(reused).toBe(first);
    expect(reused.texture).toBe(Texture.WHITE);
    expect(reused.alpha).toBe(1);
    expect(reused.tint).toBe(0xffffff);
    expect(reused.position.x).toBe(0);
    expect(reused.position.y).toBe(0);
    expect(reused.label).toBe("");
    expect(reused.visible).toBe(true);
    expect(reused.renderable).toBe(true);

    reused.destroy();
    pool.destroy();
  });

  it("keeps a bounded number of detached sprites", () => {
    const pool = new SpritePool(1);
    const first = pool.acquire(Texture.EMPTY);
    const second = pool.acquire(Texture.EMPTY);
    pool.release(first);
    pool.release(second);
    expect(pool.diagnostics()).toEqual({ created: 2, available: 1 });
    pool.destroy();
  });
});
