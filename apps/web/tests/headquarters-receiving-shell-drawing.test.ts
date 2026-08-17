import { Container, Sprite, Texture } from "pixi.js";
import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  drawHeadquartersReceivingShell,
  projectHeadquartersReceivingShell
} from "../src/presentation/renderer/headquarters-receiving-shell-drawing";
import {
  V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID,
  type V5HeadquartersInputGateAsset
} from "../src/presentation/renderer/v5-headquarters-input-gate-manifest";

describe("headquarters 3x3 receiving shell", () => {
  it("projects one receiving door for every cell in the 3x3 footprint", () => {
    const shell = projectHeadquartersReceivingShell(0, 0, [{
      position: { x: -1, y: 0 },
      connected: true,
      facing: 1,
      receivingProgress: 0.8
    }]);

    expect(shell.footprintSize).toBe(3);
    expect(shell.halfExtent * 2).toBe(CELL_SIZE * 3);
    expect(shell.doors).toHaveLength(9);
    expect(shell.doors.map(({ key }) => key)).toEqual([
      "-1,-1", "0,-1", "1,-1",
      "-1,0", "0,0", "1,0",
      "-1,1", "0,1", "1,1"
    ]);
    expect(shell.doors.filter(({ connected }) => connected)).toEqual([
      expect.objectContaining({ key: "-1,0", facing: 1, receivingProgress: 0.8 })
    ]);
  });

  it("draws nine published gate identities with cardinal rotation", () => {
    const identityContainer = new Container();
    const functionalContainer = new Container();
    const shell = projectHeadquartersReceivingShell(120, -80, [{
      position: { x: 2, y: -2 },
      connected: true,
      facing: 3,
      receivingProgress: 1
    }]);

    drawHeadquartersReceivingShell(
      identityContainer,
      functionalContainer,
      shell,
      true,
      testInputGate()
    );

    const bounds = identityContainer.getLocalBounds();
    expect(bounds.width).toBeGreaterThanOrEqual(CELL_SIZE * 3 - 8);
    expect(bounds.height).toBeGreaterThanOrEqual(CELL_SIZE * 3 - 8);
    expect(shell.doors.filter(({ connected }) => connected)).toHaveLength(1);
    const gates = identityContainer.children.filter(
      (child): child is Sprite => child instanceof Sprite
    );
    expect(gates).toHaveLength(9);
    expect(gates.every((gate) => gate.width === 56 && gate.height === 56)).toBe(true);
    expect(gates.map(({ label, angle }) => [label, angle])).toEqual([
      ["v5-headquarters-input-gate--1,-1", 0],
      ["v5-headquarters-input-gate-0,-1", 270],
      ["v5-headquarters-input-gate-1,-1", 0],
      ["v5-headquarters-input-gate--1,0", 270],
      ["v5-headquarters-input-gate-0,0", 0],
      ["v5-headquarters-input-gate-1,0", 90],
      ["v5-headquarters-input-gate--1,1", 180],
      ["v5-headquarters-input-gate-0,1", 180],
      ["v5-headquarters-input-gate-1,1", 180]
    ]);
    expect(
      functionalContainer.children.some(
        ({ label }) => label === "v5-headquarters-input-gate-progress"
      )
    ).toBe(true);

    identityContainer.destroy({ children: true });
    functionalContainer.destroy({ children: true });
  });
});

function testInputGate(): V5HeadquartersInputGateAsset {
  return {
    density: 1,
    stableAssetId: V5_HEADQUARTERS_INPUT_GATE_STABLE_ASSET_ID,
    texture: Texture.WHITE,
    logicalSize: [56, 56],
    anchor: [0.5, 0.5]
  };
}
