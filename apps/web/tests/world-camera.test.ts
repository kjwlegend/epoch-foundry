import { describe, expect, it } from "vitest";
import {
  WorldCamera,
  type CameraViewport
} from "../src/presentation/camera/world-camera";

const DESKTOP_VIEWPORT: CameraViewport = {
  screenWidth: 1_000,
  screenHeight: 800,
  clientLeft: 0,
  clientTop: 0,
  clientWidth: 1_000,
  clientHeight: 800
};

describe("WorldCamera", () => {
  it("centers the hub on a desktop viewport", () => {
    const camera = new WorldCamera(1_000);

    expect(camera.screenToGrid(500, 400, DESKTOP_VIEWPORT)).toEqual({
      x: 0,
      y: 0
    });
    expect(camera.transform(1_000, 800)).toEqual({
      zoom: 1,
      worldX: 500,
      worldY: 400
    });
  });

  it("fits the same world height inside a reserved desktop command deck", () => {
    const camera = new WorldCamera(1_440, 788);

    expect(camera.transform(1_440, 788).zoom).toBeCloseTo(788 / 900);
    expect(camera.screenToGrid(720, 394, {
      screenWidth: 1_440,
      screenHeight: 788,
      clientLeft: 0,
      clientTop: 0,
      clientWidth: 1_440,
      clientHeight: 788
    })).toEqual({ x: 0, y: 0 });
  });

  it("frames the tutorial route on narrow screens and keeps zoom anchored", () => {
    const camera = new WorldCamera(390);
    const viewport: CameraViewport = {
      screenWidth: 390,
      screenHeight: 844,
      clientLeft: 0,
      clientTop: 0,
      clientWidth: 390,
      clientHeight: 844
    };
    const anchorBefore = camera.screenToGrid(120, 400, viewport);

    expect(camera.screenToGrid(195, 422, viewport)).toEqual({
      x: -3,
      y: 0
    });
    camera.zoomAt(120, 400, 1.25, viewport);
    expect(camera.screenToGrid(120, 400, viewport)).toEqual(anchorBefore);
  });

  it("sets an exact far-world center and zoom for deterministic captures", () => {
    const camera = new WorldCamera(1_000);
    camera.setView({ x: -100_000, y: 100_000 }, 1.8);

    expect(camera.centerInCells()).toEqual({
      x: -100_000,
      y: 100_000
    });
    expect(camera.screenToGrid(500, 400, DESKTOP_VIEWPORT)).toEqual({
      x: -100_000,
      y: 100_000
    });
    expect(camera.transform(1_000, 800).zoom).toBe(1.8);
  });
});
