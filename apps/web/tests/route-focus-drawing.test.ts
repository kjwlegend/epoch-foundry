import { Graphics } from "pixi.js";
import { describe, expect, it } from "vitest";
import { drawRouteFocus } from "../src/presentation/renderer/route-focus-drawing";

describe("route focus drawing", () => {
  it("keeps the selected hub brackets outside the completed landmark", () => {
    const graphics = new Graphics();

    drawRouteFocus(
      graphics,
      {
        positions: [],
        connections: [],
        includesHub: true
      },
      { x: 0, y: 0 },
      {
        hubRadius: 48,
        selectedRadius: 51
      }
    );

    const bounds = graphics.getLocalBounds();
    expect(bounds.width).toBeGreaterThanOrEqual(104);
    expect(bounds.height).toBeGreaterThanOrEqual(104);

    graphics.destroy();
  });
});
