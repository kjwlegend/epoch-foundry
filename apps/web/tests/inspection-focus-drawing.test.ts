import { describe, expect, it } from "vitest";
import { Container, Graphics } from "pixi.js";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  createInspectionFocusDrawingModel,
  drawInspectionFocus
} from "../src/presentation/renderer/inspection-focus-drawing";

describe("inspection focus drawing model", () => {
  it("does not create world decoration without panel focus", () => {
    expect(createInspectionFocusDrawingModel(null, { x: 2, y: 3 })).toBeNull();
  });

  it("creates a broken double-outline geometry independently of selection", () => {
    const model = createInspectionFocusDrawingModel(
      { x: -2, y: 3 },
      { x: 8, y: 8 }
    );

    expect(model).toMatchObject({
      center: {
        x: -2 * CELL_SIZE,
        y: 3 * CELL_SIZE
      },
      mode: "independent"
    });
    expect(model?.paths).toHaveLength(9);
    expect(model?.paths.every((path) => path.points.length >= 2)).toBe(true);
    expect(
      model?.paths.filter((path) => path.points.length === 4)
    ).toHaveLength(4);
    expect(
      model?.paths.filter((path) => path.points.length === 3)
    ).toHaveLength(4);
    expect(
      model?.paths.filter((path) => path.points.length === 5)
    ).toHaveLength(1);
  });

  it("uses only outer corner tabs when panel focus and selection share a cell", () => {
    const model = createInspectionFocusDrawingModel(
      { x: 4, y: -1 },
      { x: 4, y: -1 }
    );

    expect(model?.mode).toBe("selected");
    expect(model?.paths).toHaveLength(4);
    expect(model?.paths.every((path) => path.points.length === 4)).toBe(true);
  });

  it("keeps marker geometry in screen space at 0.5 world zoom", () => {
    const world = new Container();
    const graphics = new Graphics();
    world.scale.set(0.5);
    world.addChild(graphics);

    drawInspectionFocus(graphics, { x: 2, y: -3 }, { x: 8, y: 8 });

    expect(graphics.scale.x).toBe(2);
    expect(graphics.scale.y).toBe(2);
    expect(graphics.position.x).toBe(2 * CELL_SIZE);
    expect(graphics.position.y).toBe(-3 * CELL_SIZE);
    expect(graphics.pivot.x).toBe(2 * CELL_SIZE);
    expect(graphics.pivot.y).toBe(-3 * CELL_SIZE);

    const model = createInspectionFocusDrawingModel(
      { x: 2, y: -3 },
      { x: 8, y: 8 }
    );
    const firstPoint = model?.paths[0]?.points[0];
    expect(firstPoint).toBeDefined();
    expect(
      Math.abs(
        ((firstPoint?.x ?? 0) - (model?.center.x ?? 0)) *
          graphics.scale.x *
          world.scale.x
      )
    ).toBe(Math.abs((firstPoint?.x ?? 0) - (model?.center.x ?? 0)));
  });

  it("tracks later camera zoom changes and resets without focus", () => {
    const world = new Container();
    const graphics = new Graphics();
    world.scale.set(0.5);
    world.addChild(graphics);
    drawInspectionFocus(graphics, { x: 1, y: 1 }, null);

    world.scale.set(1.25);
    graphics.onRender?.({} as never);

    expect(graphics.scale.x).toBeCloseTo(0.8);
    expect(graphics.scale.y).toBeCloseTo(0.8);

    drawInspectionFocus(graphics, null, null);

    expect(graphics.onRender).toBeNull();
    expect(graphics.position.x).toBe(0);
    expect(graphics.position.y).toBe(0);
    expect(graphics.pivot.x).toBe(0);
    expect(graphics.pivot.y).toBe(0);
    expect(graphics.scale.x).toBe(1);
    expect(graphics.scale.y).toBe(1);
  });

  it("is stable for equivalent coordinate values", () => {
    const first = createInspectionFocusDrawingModel(
      { x: 1, y: 2 },
      { x: 0, y: 2 }
    );
    const second = createInspectionFocusDrawingModel(
      { x: 1, y: 2 },
      { x: 0, y: 2 }
    );

    expect(second).toEqual(first);
  });
});
