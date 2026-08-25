import type { ResourceNodeSnapshot } from "@fluxloom/sim";
import { Container, Graphics } from "pixi.js";
import type { VisibleCells } from "../camera/world-camera";
import type { BeltTopologySegment } from "./belt-topology";
import {
  projectV5WorldComposition,
  type V5WorldCompositionModel,
  type V5WorldDetail,
  type V5WorldEcologyDetail,
  type V5WorldMacroBlock
} from "./v5-world-composition-model";

const PALETTE = {
  warmSand: 0xf0d3a2,
  sand: 0xe2bd86,
  sunWashed: 0xf5dfb4,
  clay: 0xc99568,
  hardpan: 0xb99a72,
  aqua: 0x83c9c4,
  aquaDeep: 0x4aaab0,
  aquaEdge: 0xd2eee1,
  shoreSand: 0xe4bc7a,
  shoreRock: 0x968b78,
  ecology: 0x6e8f5b,
  ecologyLight: 0x91ad68,
  gravel: 0x817466,
  scrub: 0x8f9868,
  dryGrass: 0xb18a5e,
  detailShadow: 0x67594b
} as const;

/**
 * Low-frequency identity for the V5 desktop world. This is intentionally a
 * presentation-only layer: nothing here participates in placement, collision,
 * resource authority, routing or persistence.
 */
export class V5WorldEnvironmentLayer {
  readonly container = new Container();
  private readonly macro = new Graphics();
  private readonly water = new Graphics();
  private readonly ecology = new Graphics();
  private readonly networkBackings = new Graphics();
  private readonly details = new Graphics();

  constructor() {
    this.container.label = "v5-world-environment";
    this.macro.label = "v5-world-macro-sandstone";
    this.water.label = "v5-world-aqua-edge";
    this.ecology.label = "v5-world-ecology-edge";
    this.networkBackings.label = "v5-world-network-backings";
    this.details.label = "v5-world-mid-detail";
    this.container.addChild(
      this.macro,
      this.water,
      this.ecology,
      this.networkBackings,
      this.details
    );
  }

  draw(
    visible: VisibleCells,
    seed: number,
    resourceNodes: readonly ResourceNodeSnapshot[],
    topology: ReadonlyMap<string, BeltTopologySegment>
  ): V5WorldCompositionModel {
    const model = projectV5WorldComposition(
      visible,
      seed,
      resourceNodes,
      topology
    );
    this.clear();
    drawMacro(this.macro, model);
    drawWater(this.water, model);
    drawEcology(this.ecology, model.ecology);
    drawNetworkBackings(this.networkBackings, model.networkBackings);
    drawDetails(this.details, model.details);
    return model;
  }

  clear(): void {
    this.macro.clear();
    this.water.clear();
    this.ecology.clear();
    this.networkBackings.clear();
    this.details.clear();
  }
}

function drawMacro(
  graphics: Graphics,
  model: V5WorldCompositionModel
): void {
  const { coverage } = model;
  const left = (coverage.minX - 1) * 56 - 28;
  const top = (coverage.minY - 1) * 56 - 28;
  const width = (coverage.maxX - coverage.minX + 3) * 56;
  const height = (coverage.maxY - coverage.minY + 3) * 56;
  graphics
    .rect(left, top, width, height)
    .fill({ color: PALETTE.warmSand, alpha: 0.72 });
  for (const block of model.macroBlocks) {
    drawMacroBlock(graphics, block);
  }
}

function drawMacroBlock(
  graphics: Graphics,
  block: V5WorldMacroBlock
): void {
  const cosine = Math.cos(block.rotation);
  const sine = Math.sin(block.rotation);
  const corners: readonly (readonly [number, number])[] = [
    [-block.halfWidth, -block.halfHeight],
    [block.halfWidth, -block.halfHeight * 0.92],
    [block.halfWidth * 0.94, block.halfHeight],
    [-block.halfWidth * 0.96, block.halfHeight * 0.94]
  ];
  const points = corners.flatMap(([x, y]) => [
    block.centerX + x * cosine - y * sine,
    block.centerY + x * sine + y * cosine
  ]);
  graphics
    .poly(points)
    .fill({
      color: macroColor(block.tone),
      alpha: block.alpha + 0.035
    });
}

function drawWater(
  graphics: Graphics,
  model: V5WorldCompositionModel
): void {
  if (model.water.length < 3) return;
  graphics
    .poly(model.water.flatMap(({ x, y }) => [x, y]))
    .fill({ color: PALETTE.aquaDeep, alpha: 0.20 })
    .poly(model.water.flatMap(({ x, y }) => [x, y]))
    .fill({ color: PALETTE.aqua, alpha: 0.38 });
  if (model.shoreline.length < 2) return;
  const points = model.shoreline;
  traceSmoothShoreline(graphics, points, 17);
  graphics.stroke({
    color: PALETTE.shoreSand,
    width: 24,
    alpha: 0.66,
    cap: "round",
    join: "round"
  });
  traceSmoothShoreline(graphics, points, 22);
  graphics.stroke({
    color: PALETTE.shoreRock,
    width: 7,
    alpha: 0.30,
    cap: "round",
    join: "round"
  });
  traceSmoothShoreline(graphics, points, 0);
  graphics.stroke({
    color: PALETTE.aquaEdge,
    width: 8,
    alpha: 0.20,
    cap: "round",
    join: "round"
  });
  traceSmoothShoreline(graphics, points, 0);
  graphics.stroke({
    color: PALETTE.aquaEdge,
    width: 1.25,
    alpha: 0.78,
    cap: "round",
    join: "round"
  });
}

function drawEcology(
  graphics: Graphics,
  details: readonly V5WorldEcologyDetail[]
): void {
  for (const detail of details) {
    if (detail.kind === "reed") {
      drawReed(graphics, detail);
      continue;
    }
    if (detail.kind === "rock") {
      const radius = 5.5 * detail.scale;
      graphics
        .ellipse(detail.x + 4, detail.y + 5, radius, radius * 0.55)
        .fill({ color: PALETTE.detailShadow, alpha: 0.18 })
        .poly([
          detail.x - radius,
          detail.y + radius * 0.35,
          detail.x - radius * 0.45,
          detail.y - radius * 0.8,
          detail.x + radius * 0.78,
          detail.y - radius * 0.55,
          detail.x + radius,
          detail.y + radius * 0.4,
          detail.x,
          detail.y + radius * 0.78
        ])
        .fill({ color: PALETTE.shoreRock, alpha: 0.58 });
      continue;
    }
    const radius = 7 * detail.scale;
    graphics
      .ellipse(detail.x + 4, detail.y + 5, radius * 1.05, radius * 0.62)
      .fill({ color: PALETTE.detailShadow, alpha: 0.18 })
      .ellipse(detail.x, detail.y, radius, radius * 0.82)
      .fill({ color: PALETTE.ecology, alpha: 0.62 })
      .ellipse(
        detail.x - radius * 0.25,
        detail.y - radius * 0.35,
        radius * 0.46,
        radius * 0.35
      )
      .fill({ color: PALETTE.ecologyLight, alpha: 0.66 });
  }
}

function drawNetworkBackings(
  graphics: Graphics,
  backings: V5WorldCompositionModel["networkBackings"]
): void {
  for (const backing of backings) {
    // Belt identity bodies now own the visible lane. The warm-dirt atlas path
    // remains a separate route layer; these retired procedural rectangles
    // would otherwise read as a second belt body underneath it.
    if (backing.kind === "belt") continue;
    const color = PALETTE.shoreSand;
    const edge = PALETTE.shoreRock;
    const angle = backing.rotation * (Math.PI / 180);
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const polygon = rotatedRectangle(
      backing.x,
      backing.y,
      backing.width,
      backing.height,
      cosine,
      sine
    );
    graphics
      .poly(
        rotatedRectangle(
          backing.x + 5,
          backing.y + 7,
          backing.width + 2,
          backing.height + 2,
          cosine,
          sine
        )
      )
      .fill({ color: PALETTE.detailShadow, alpha: 0.17 })
      .poly(polygon)
      .fill({ color, alpha: 0.72 })
      .poly(
        rotatedRectangle(
          backing.x,
          backing.y,
          backing.width - 4,
          backing.height - 4,
          cosine,
          sine
        )
      )
      .stroke({ color: edge, width: 1.5, alpha: 0.48 });
  }
}

function traceSmoothShoreline(
  graphics: Graphics,
  points: readonly { readonly x: number; readonly y: number }[],
  offsetX: number
): void {
  const first = points[0];
  if (!first) return;
  graphics.moveTo(first.x + offsetX, first.y);
  for (let index = 1; index < points.length - 1; index += 1) {
    const point = points[index]!;
    const next = points[index + 1]!;
    graphics.quadraticCurveTo(
      point.x + offsetX,
      point.y,
      (point.x + next.x) / 2 + offsetX,
      (point.y + next.y) / 2
    );
  }
  const last = points.at(-1);
  if (last) graphics.lineTo(last.x + offsetX, last.y);
}

function rotatedRectangle(
  centerX: number,
  centerY: number,
  width: number,
  height: number,
  cosine: number,
  sine: number
): number[] {
  const corners: readonly (readonly [number, number])[] = [
    [-width / 2, -height / 2],
    [width / 2, -height / 2],
    [width / 2, height / 2],
    [-width / 2, height / 2]
  ];
  return corners.flatMap(([x, y]) => [
    centerX + x * cosine - y * sine,
    centerY + x * sine + y * cosine
  ]);
}

function resourceShardPolygon(
  x: number,
  y: number,
  length: number,
  cosine: number,
  sine: number
): number[] {
  const points: readonly (readonly [number, number])[] = [
    [-length, length * 0.25],
    [-length * 0.30, -length * 0.64],
    [length * 0.72, -length * 0.35],
    [length, length * 0.28],
    [length * 0.08, length * 0.68]
  ];
  return points.flatMap(([localX, localY]) => [
    x + localX * cosine - localY * sine,
    y + localX * sine + localY * cosine
  ]);
}

function drawReed(
  graphics: Graphics,
  detail: V5WorldEcologyDetail
): void {
  const cosine = Math.cos(detail.rotation);
  const sine = Math.sin(detail.rotation);
  for (const offset of [-3, 0, 3]) {
    const x = detail.x + offset * cosine;
    const y = detail.y + offset * sine;
    graphics
      .moveTo(x, y)
      .lineTo(
        x - sine * 12 * detail.scale,
        y + cosine * 12 * detail.scale
      )
      .stroke({
        color: PALETTE.ecologyLight,
        width: 1.2,
        alpha: 0.58,
        cap: "round"
      });
  }
}

function drawDetails(
  graphics: Graphics,
  details: readonly V5WorldDetail[]
): void {
  for (const detail of details) {
    if (detail.kind === "gravel") {
      const radius = 2.8 * detail.scale;
      graphics
        .ellipse(detail.x + 2.5, detail.y + 3, radius * 1.2, radius * 0.6)
        .fill({ color: PALETTE.detailShadow, alpha: 0.16 })
        .ellipse(detail.x, detail.y, radius, radius * 0.74)
        .fill({ color: PALETTE.gravel, alpha: 0.35 });
      continue;
    }
    if (detail.kind === "scrub") {
      const radius = 4.5 * detail.scale;
      graphics
        .ellipse(detail.x + 3, detail.y + 3, radius, radius * 0.6)
        .fill({ color: PALETTE.detailShadow, alpha: 0.13 })
        .ellipse(detail.x, detail.y, radius, radius * 0.72)
        .fill({ color: PALETTE.scrub, alpha: 0.28 });
      continue;
    }
    const cosine = Math.cos(detail.rotation);
    const sine = Math.sin(detail.rotation);
    const length = 8 * detail.scale;
    graphics
      .moveTo(detail.x - cosine * length, detail.y - sine * length)
      .lineTo(detail.x + cosine * length, detail.y + sine * length)
      .stroke({
        color: PALETTE.dryGrass,
        width: 1.1,
        alpha: 0.30,
        cap: "round"
      });
  }
}

function macroColor(
  tone: V5WorldMacroBlock["tone"]
): number {
  if (tone === "sun-washed") return PALETTE.sunWashed;
  if (tone === "clay") return PALETTE.clay;
  if (tone === "hardpan") return PALETTE.hardpan;
  return PALETTE.sand;
}
