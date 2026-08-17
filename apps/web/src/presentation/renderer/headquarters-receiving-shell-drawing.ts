import type { Direction } from "@fluxloom/sim";
import { Container, Graphics, Sprite } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import {
  headquartersInputGateRotationDegrees,
  type V5HeadquartersInputGateAsset
} from "./v5-headquarters-input-gate-manifest";
import { WORLD_COLORS } from "./world-palette";

export interface HeadquartersReceivingDoorState {
  readonly position: { readonly x: number; readonly y: number };
  readonly connected: boolean;
  /** Named edge that the material crosses before travelling into the HQ. */
  readonly facing?: Direction;
  /** Authoritative output-item progress, normalized to 0..1. */
  readonly receivingProgress: number | null;
}

export interface HeadquartersReceivingDoorModel {
  readonly key: string;
  readonly gridX: number;
  readonly gridY: number;
  readonly centerX: number;
  readonly centerY: number;
  readonly connected: boolean;
  readonly facing: Direction;
  readonly receivingProgress: number | null;
}

export interface HeadquartersReceivingShellModel {
  readonly centerX: number;
  readonly centerY: number;
  readonly footprintSize: 3;
  readonly halfExtent: number;
  readonly doors: readonly HeadquartersReceivingDoorModel[];
}

const FOOTPRINT_SIZE = 3;
const HALF_EXTENT = (CELL_SIZE * FOOTPRINT_SIZE) / 2;

/**
 * Projects the one logical headquarters receiver as a nine-cell physical
 * receiving surface. Door state is presentation-only and is sourced from
 * real connected output ports and their authoritative item progress.
 */
export function projectHeadquartersReceivingShell(
  centerX: number,
  centerY: number,
  states: readonly HeadquartersReceivingDoorState[] = []
): HeadquartersReceivingShellModel {
  const stateByPosition = new Map(
    states.map((state) => [
      `${state.position.x},${state.position.y}`,
      state
    ])
  );
  const anchorX = Math.round(centerX / CELL_SIZE);
  const anchorY = Math.round(centerY / CELL_SIZE);
  const doors: HeadquartersReceivingDoorModel[] = [];
  for (let gridY = -1; gridY <= 1; gridY += 1) {
    for (let gridX = -1; gridX <= 1; gridX += 1) {
      const position = { x: anchorX + gridX, y: anchorY + gridY };
      const state = stateByPosition.get(`${position.x},${position.y}`);
      doors.push({
        key: `${gridX},${gridY}`,
        gridX,
        gridY,
        centerX: centerX + gridX * CELL_SIZE,
        centerY: centerY + gridY * CELL_SIZE,
        connected: state?.connected ?? false,
        facing: state?.facing ?? defaultDoorFacing(gridX, gridY),
        receivingProgress: state?.receivingProgress ?? null
      });
    }
  }
  return {
    centerX,
    centerY,
    footprintSize: FOOTPRINT_SIZE,
    halfExtent: HALF_EXTENT,
    doors
  };
}

export function drawHeadquartersReceivingShell(
  identityContainer: Container,
  functionalContainer: Container,
  model: HeadquartersReceivingShellModel,
  selected: boolean,
  inputGate: V5HeadquartersInputGateAsset
): void {
  clearHeadquartersReceivingShell(identityContainer, functionalContainer);
  const outline = new Graphics();
  outline.label = "v5-headquarters-receiving-shell-outline";
  const { centerX, centerY, halfExtent } = model;
  const outerInset = 3;
  outline
    .roundRect(
      centerX - halfExtent + outerInset,
      centerY - halfExtent + outerInset,
      (halfExtent - outerInset) * 2,
      (halfExtent - outerInset) * 2,
      14
    )
    .fill({ color: WORLD_COLORS.groundSoilDark, alpha: 0.08 })
    .stroke({
      color: WORLD_COLORS.brassDark,
      width: selected ? 3 : 2,
      alpha: selected ? 0.88 : 0.46
    });
  identityContainer.addChild(outline);

  for (const door of model.doors) {
    identityContainer.addChild(receivingGateSprite(inputGate, door));
  }
  const progressOverlay = new Graphics();
  progressOverlay.label = "v5-headquarters-input-gate-progress";
  for (const door of model.doors) {
    drawReceivingProgress(progressOverlay, door);
  }
  functionalContainer.addChild(progressOverlay);
}

export function clearHeadquartersReceivingShell(
  identityContainer: Container,
  functionalContainer: Container
): void {
  for (const child of identityContainer.removeChildren()) child.destroy();
  for (const child of functionalContainer.removeChildren()) child.destroy();
}

function receivingGateSprite(
  inputGate: V5HeadquartersInputGateAsset,
  door: HeadquartersReceivingDoorModel
): Sprite {
  const sprite = new Sprite(inputGate.texture);
  sprite.label = `v5-headquarters-input-gate-${door.key}`;
  sprite.texture.source.scaleMode = "nearest";
  sprite.anchor.set(inputGate.anchor[0], inputGate.anchor[1]);
  sprite.position.set(door.centerX, door.centerY);
  sprite.width = inputGate.logicalSize[0];
  sprite.height = inputGate.logicalSize[1];
  sprite.angle = headquartersInputGateRotationDegrees(door.facing);
  return sprite;
}

function drawReceivingProgress(
  graphics: Graphics,
  door: HeadquartersReceivingDoorModel
): void {
  const progress = door.receivingProgress === null
    ? 0
    : clamp(door.receivingProgress, 0, 1);
  const opening = progress <= 0.52
    ? 0
    : smoothstep((progress - 0.52) / 0.48);
  const pulseAlpha = door.receivingProgress === null
    ? door.connected ? 0.38 : 0.14
    : 0.42 + opening * 0.5;
  graphics
    .moveTo(door.centerX - 5, door.centerY)
    .lineTo(door.centerX + 5, door.centerY)
    .moveTo(door.centerX + 1, door.centerY - 4)
    .lineTo(door.centerX + 5, door.centerY)
    .lineTo(door.centerX + 1, door.centerY + 4)
    .stroke({
      color: WORLD_COLORS.highlight,
      width: 2,
      alpha: pulseAlpha,
      cap: "round",
      join: "round"
    });
}

function defaultDoorFacing(gridX: number, gridY: number): Direction {
  if (Math.abs(gridY) >= Math.abs(gridX) && gridY !== 0) {
    return gridY < 0 ? 0 : 2;
  }
  if (gridX > 0) return 1;
  if (gridX < 0) return 3;
  return 0;
}

function smoothstep(value: number): number {
  const normalized = clamp(value, 0, 1);
  return normalized * normalized * (3 - 2 * normalized);
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
