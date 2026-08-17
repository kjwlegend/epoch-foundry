import type {
  BuildingSnapshot,
  GridPosition
} from "@fluxloom/sim";
import { Container, Graphics, Text } from "pixi.js";
import {
  inverseWorldZoom,
  resolveFirstOperationAnchor
} from "./first-operation-anchor-model";
import { WORLD_COLORS } from "./world-palette";

export class FirstOperationAnchorLayer {
  readonly container = new Container();

  private readonly plate = new Graphics();
  private readonly label = new Text({
    text: "1",
    style: {
      fill: WORLD_COLORS.highlight,
      fontFamily:
        "Azeret Mono Variable, Azeret Mono, monospace",
      fontSize: 13,
      fontWeight: "800"
    }
  });
  private cameraZoom: number | null = null;

  constructor() {
    this.container.visible = false;
    this.container.eventMode = "none";
    this.label.anchor.set(0.5);
    this.label.position.set(0, -15);
    this.container.addChild(this.plate, this.label);
    this.drawMarker();
  }

  draw(
    buildings: readonly BuildingSnapshot[],
    selectedPosition: GridPosition | null,
    candidateArt: boolean
  ): void {
    const placement = resolveFirstOperationAnchor(
      buildings,
      selectedPosition,
      candidateArt
    );
    this.container.visible = placement !== null;
    if (!placement) return;
    this.container.position.set(
      placement.worldEdge.x,
      placement.worldEdge.y
    );
    this.container.rotation = placement.rotation;
    this.label.rotation = -placement.rotation;
  }

  setCameraZoom(zoom: number): boolean {
    if (this.cameraZoom === zoom) return false;
    this.cameraZoom = zoom;
    const scale = inverseWorldZoom(zoom);
    this.container.scale.set(scale);
    return true;
  }

  private drawMarker(): void {
    this.plate
      .moveTo(0, -5)
      .lineTo(0, 0)
      .stroke({
        color: WORLD_COLORS.highlight,
        width: 2.4,
        alpha: 1
      })
      .circle(0, -15, 10)
      .fill({
        color: WORLD_COLORS.field,
        alpha: 0.98
      })
      .stroke({
        color: WORLD_COLORS.resource,
        width: 2.2,
        alpha: 1
      });
  }
}
