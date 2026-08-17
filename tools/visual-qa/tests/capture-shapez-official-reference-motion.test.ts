import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { summarizeMotionSeries } from
  "../capture-shapez-official-reference-motion";

describe("official black-box motion attribution", () => {
  it("separates route-local changes from unrelated canvas changes", () => {
    const first = solidFrame();
    const second = solidFrame();
    setPixel(second, 2, 2, [255, 255, 255, 255]);
    const third = solidFrame();
    setPixel(third, 8, 8, [255, 255, 255, 255]);
    const frames = [first, second, third].map((frame) => PNG.sync.write(frame));

    const whole = summarizeMotionSeries(frames, [0, 750, 1_500], 750, null);
    const route = summarizeMotionSeries(
      frames,
      [0, 750, 1_500],
      750,
      { x: 0, y: 0, width: 5, height: 5 }
    );

    expect(whole.changedTransitionCount).toBe(2);
    expect(route.changedTransitionCount).toBe(2);
    expect(route.transitions[0]?.differenceBounds).toEqual({
      minX: 2,
      minY: 2,
      maxX: 2,
      maxY: 2
    });
    expect(route.transitions[1]?.differenceBounds).toEqual({
      minX: 2,
      minY: 2,
      maxX: 2,
      maxY: 2
    });
  });

  it("fails closed on mismatched frame and timestamp counts", () => {
    expect(() => summarizeMotionSeries(
      [PNG.sync.write(solidFrame()), PNG.sync.write(solidFrame())],
      [0],
      750,
      null
    )).toThrow(/matching arrays/);
  });
});

function solidFrame(): PNG {
  const png = new PNG({ width: 10, height: 10, colorType: 6 });
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) {
      setPixel(png, x, y, [0, 0, 0, 255]);
    }
  }
  return png;
}

function setPixel(
  png: PNG,
  x: number,
  y: number,
  rgba: readonly [number, number, number, number]
): void {
  const offset = (y * png.width + x) * 4;
  for (let channel = 0; channel < rgba.length; channel += 1) {
    png.data[offset + channel] = rgba[channel] ?? 0;
  }
}
