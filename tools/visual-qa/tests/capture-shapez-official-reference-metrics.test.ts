import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import {
  findNeutralResourceCell
} from "../capture-shapez-official-reference-metrics";

describe("official black-box visible resource detector", () => {
  it("finds a neutral circular cell and rejects a square decoy", () => {
    const png = new PNG({ width: 240, height: 180, colorType: 6 });
    fill(png, [235, 237, 241, 255]);
    drawCircleCell(png, 90, 120, 13);
    drawSquareCell(png, 150, 120, 13);

    expect(findNeutralResourceCell(PNG.sync.write(png))).toMatchObject({
      x: 90,
      y: 120
    });
  });
});

function fill(
  png: PNG,
  rgba: readonly [number, number, number, number]
): void {
  for (let y = 0; y < png.height; y += 1) {
    for (let x = 0; x < png.width; x += 1) setPixel(png, x, y, rgba);
  }
}

function drawCircleCell(png: PNG, centerX: number, centerY: number, radius: number) {
  for (let y = centerY - radius; y <= centerY + radius; y += 1) {
    for (let x = centerX - radius; x <= centerX + radius; x += 1) {
      const distance = Math.hypot(x - centerX, y - centerY);
      if (distance <= radius) setPixel(png, x, y, [205, 207, 211, 255]);
      if (distance >= radius - 2 && distance <= radius) {
        setPixel(png, x, y, [158, 160, 165, 255]);
      }
      if (Math.abs(x - centerX) <= 1 || Math.abs(y - centerY) <= 1) {
        if (distance <= radius) setPixel(png, x, y, [158, 160, 165, 255]);
      }
    }
  }
}

function drawSquareCell(png: PNG, centerX: number, centerY: number, radius: number) {
  for (let y = centerY - radius; y <= centerY + radius; y += 1) {
    for (let x = centerX - radius; x <= centerX + radius; x += 1) {
      const edge =
        Math.abs(x - centerX) >= radius - 2 ||
        Math.abs(y - centerY) >= radius - 2;
      setPixel(
        png,
        x,
        y,
        edge ? [158, 160, 165, 255] : [205, 207, 211, 255]
      );
    }
  }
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
