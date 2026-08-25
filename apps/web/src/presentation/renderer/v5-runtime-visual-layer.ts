import {
  HUB_POSITION,
  type CivilizationSnapshot,
  type BuildingSnapshot,
  type Direction,
  type GridPosition,
  type ResourceNodeSnapshot,
  type SimulationWorldSnapshot
} from "@fluxloom/sim";
import type {
  RuntimeEraId
} from "../../application/civilization/era-id";
import { Container, Sprite } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import type {
  V5RuntimeVisualAsset,
  V5RuntimeVisualAssetSet,
  V5RuntimeVisualPass
} from "./v5-runtime-visual-manifest";
import { v5VisualAssetKey } from "./v5-runtime-visual-manifest";
import type { VisibleCells } from "../camera/world-camera";
import type { BeltTopologySegment } from "./belt-topology";
import type { V5ConveyorRuntimeAssetSet } from "./v5-conveyor-runtime-manifest";
import type { CurrentPlayerVisualAssets } from "./v5-current-player-visuals";
import {
  buildingSpatialRenderModel,
  type BuildingRenderCatalog
} from "./building-spatial-render-model";
import { SpritePool } from "./sprite-pool";
import {
  PALISADE_FENCE_BUILDING_ID
} from "./palisade-fence-topology";
import type {
  BuildPreview
} from "../../application/controllers/build-tool-model";
import type {
  V5PalisadeFenceRuntimeAssetSet
} from "./v5-palisade-fence-runtime-manifest";
import {
  resolveHeadquartersEraVisual,
  type HeadquartersEraVisualResolution
} from "./headquarters-era-visual";

const OUTPOST_SETTLEMENT_ID = "settlement.mvp.outpost-01";
const OUTPOST_STAGE_ID = "settlement-stage.outpost";
export const RESOURCE_NODE_IDENTITY_VISUAL_SCALE = 0.57;

export class V5RuntimeVisualLayer {
  readonly groundContainer = new Container();
  readonly routeContainer = new Container();
  readonly shadowContainer = new Container();
  readonly identityContainer = new Container();
  readonly emissiveContainer = new Container();
  readonly placementPreviewContainer = new Container();
  private lastOutpostIdentity: V5OutpostIdentity | null = null;
  private lastHeadquartersVisualResolution = resolveHeadquartersEraVisual(
    null,
    new Map()
  );
  private readonly sprites = new SpritePool();

  constructor(
    private readonly assetSet: V5RuntimeVisualAssetSet,
    private readonly conveyorAssets: V5ConveyorRuntimeAssetSet | null,
    private readonly palisadeFenceAssets: V5PalisadeFenceRuntimeAssetSet,
    private readonly currentPlayerVisuals: CurrentPlayerVisualAssets,
    private readonly catalog: BuildingRenderCatalog
  ) {
    this.groundContainer.label = "v5-ground-surface";
    this.routeContainer.label = "v5-ground-routes";
    this.identityContainer.label = "v5-identity-body";
    this.emissiveContainer.label = "v5-emissive-mask";
    this.placementPreviewContainer.label = "v5-building-placement-ghost";
  }

  drawGround(
    visible: VisibleCells,
    seed: number,
    resourceNodes: readonly ResourceNodeSnapshot[],
    topology: ReadonlyMap<string, BeltTopologySegment>
  ): void {
    this.clearGround();
    const coverage = expand(visible, 1);
    for (let y = coverage.minY; y <= coverage.maxY; y += 1) {
      for (let x = coverage.minX; x <= coverage.maxX; x += 1) {
        const variant = groundVariant(seed, x, y);
        const asset = this.requireAsset(
          "asset.world.ground.warm-season",
          variant,
          "surface"
        );
        this.groundContainer.addChild(
          spriteFor(this.sprites, asset, { x, y }, 1, 0)
        );
      }
    }
    const beltCells = new Set(topology.keys());
    const forestNode = resourceNodes.find(
      ({ resourceNodeId }) => resourceNodeId === "resource-node.forest"
    );
    if (forestNode) {
      const roadCells = routeCells(HUB_POSITION, forestNode.position);
      const roadCellSet = new Set(roadCells.map(gridKey));
      for (const position of roadCells) {
        if (!contains(coverage, position) || beltCells.has(gridKey(position))) {
          continue;
        }
        const road = roadTopologyAt(position, roadCellSet);
        const asset = this.requireTopologyAsset(
          "asset.world.path.warm-dirt",
          road.kind,
          "surface"
        );
        this.routeContainer.addChild(
          spriteFor(this.sprites, asset, position, 0.92, directionAngle(road.direction))
        );
      }
    }
  }

  clearGround(): void {
    clearContainer(this.groundContainer, this.sprites);
    clearContainer(this.routeContainer, this.sprites);
  }

  drawStructures(
    buildings: readonly BuildingSnapshot[],
    headquartersEraId: RuntimeEraId | null,
    resourceNodes: readonly ResourceNodeSnapshot[],
    topology: ReadonlyMap<string, BeltTopologySegment>,
    civilizationSnapshot: CivilizationSnapshot | null = null
  ): void {
    clearContainer(this.shadowContainer, this.sprites);
    clearContainer(this.identityContainer, this.sprites);
    clearContainer(this.emissiveContainer, this.sprites);
    for (const node of resourceNodes) {
      const visual = this.currentPlayerVisuals.resourceNodes.get(node.resourceNodeId);
      if (!visual) {
        throw new Error(`current player visual registry lacks resource node ${node.resourceNodeId}`);
      }
      const nodeIdentity = resourceNodeIdentityFor(
        this.sprites,
        visual.body,
        node.resourceNodeId,
        node.position,
        RESOURCE_NODE_IDENTITY_VISUAL_SCALE
      );
      const nodeShadow = resourceNodeIdentityFor(
        this.sprites,
        visual.contactShadow,
        node.resourceNodeId,
        node.position,
        RESOURCE_NODE_IDENTITY_VISUAL_SCALE
      );
      nodeIdentity.label = `${nodeIdentity.label}-body`;
      nodeShadow.label = `${nodeShadow.label}-contact-shadow`;
      this.shadowContainer.addChild(nodeShadow);
      this.identityContainer.addChild(nodeIdentity);
    }
    for (const building of buildings) {
      if (building.kind === "belt") {
        const segment = topology.get(gridKey(building.position));
        const body = segment && this.conveyorAssets
          ? this.conveyorAssets.resolve(segment)
          : null;
        // A missing published conveyor frame is intentionally fail-closed;
        // never rotate or revive the retired generic belt raster.
        if (!body) continue;
        this.identityContainer.addChild(
          spriteFor(
            this.sprites,
            body,
            building.position,
            1,
            0
          )
        );
        continue;
      }
      // The connected SVG family is the sole world and placement identity for
      // fences. The older raster remains catalog-only.
      if (building.buildingId === PALISADE_FENCE_BUILDING_ID) continue;
      // HQ identity is era-aware and is drawn once below from the authoritative
      // civilization visual variant, even if a snapshot happens to include it.
      if (building.buildingId === "building.hub") continue;
      const identity = this.currentPlayerVisuals.buildingsById.get(building.buildingId);
      if (!identity) {
        throw new Error(`current player visual registry lacks building ${building.buildingId}`);
      }
      const center = footprintCenter(
        buildingSpatialRenderModel(building, this.catalog).footprint
      );
      const angle = buildingIdentityAngle(building);
      const visualScale = buildingIdentityVisualScale(
        building.buildingId,
        identity.body.logicalSize
      );
      const body = spriteFor(this.sprites, identity.body, center, 1, angle, visualScale);
      const shadow = spriteFor(
        this.sprites,
        identity.contactShadow,
        center,
        1,
        angle,
        visualScale
      );
      body.label = `v5-building-${building.buildingId}-body`;
      shadow.label = `v5-building-${building.buildingId}-contact-shadow`;
      this.shadowContainer.addChild(shadow);
      this.identityContainer.addChild(body);
      if (identity.emissive) {
        const emissive = spriteFor(
          this.sprites,
          identity.emissive,
          center,
          1,
          angle,
          visualScale
        );
        emissive.label = `v5-building-${building.buildingId}-emissive`;
        this.emissiveContainer.addChild(emissive);
      }
    }
    this.drawOutpost(civilizationSnapshot);
    this.drawHeadquarters(headquartersEraId);
    this.lastOutpostIdentity = outpostIdentity(civilizationSnapshot);
  }

  needsCivilizationVisualRedraw(
    civilizationSnapshot: CivilizationSnapshot | null
  ): boolean {
    return !sameOutpostIdentity(
      this.lastOutpostIdentity,
      outpostIdentity(civilizationSnapshot)
    );
  }

  drawHeadquarters(headquartersEraId: RuntimeEraId | null): void {
    const resolution = resolveHeadquartersEraVisual(
      headquartersEraId,
      this.currentPlayerVisuals.headquartersByEraId
    );
    this.lastHeadquartersVisualResolution = resolution;
    const { visual: identity } = resolution;
    if (!identity) return;
    const body = spriteFor(this.sprites, identity.body, HUB_POSITION, 1, 0);
    const shadow = spriteFor(this.sprites, identity.contactShadow, HUB_POSITION, 1, 0);
    const labelSuffix = resolution.resolvedEraId;
    body.label = `v5-building-building.hub-${labelSuffix}-body`;
    shadow.label = `v5-building-building.hub-${labelSuffix}-contact-shadow`;
    this.shadowContainer.addChild(shadow);
    this.identityContainer.addChild(body);
    if (identity.emissive) {
      const emissive = spriteFor(this.sprites, identity.emissive, HUB_POSITION, 1, 0);
      emissive.label = `v5-building-building.hub-${labelSuffix}-emissive`;
      this.emissiveContainer.addChild(emissive);
    }
  }

  headquartersVisualStatus(): HeadquartersEraVisualResolution {
    return this.lastHeadquartersVisualResolution;
  }

  hasCoveredBuilding(building: BuildingSnapshot): boolean {
    return building.kind === "belt" ||
      this.currentPlayerVisuals.buildingsById.has(building.buildingId);
  }

  drawBuildingPlacementPreview(
    preview: BuildPreview | null,
    direction: Direction
  ): void {
    clearContainer(this.placementPreviewContainer, this.sprites);
    if (
      !preview ||
      preview.mode !== "place" ||
      preview.runtimeKind === "belt"
    ) {
      return;
    }

    if (preview.buildingId === PALISADE_FENCE_BUILDING_ID) {
      const asset = this.palisadeFenceAssets.resolve(0);
      if (!asset) {
        throw new Error("published palisade fence SVG lacks isolated preview");
      }
      const sprite = this.sprites.acquire(asset.texture);
      sprite.texture.source.scaleMode = "linear";
      sprite.anchor.set(asset.anchor[0], asset.anchor[1]);
      sprite.position.set(
        preview.spatial.anchor.x * CELL_SIZE,
        preview.spatial.anchor.y * CELL_SIZE
      );
      sprite.width = asset.renderSize[0];
      sprite.height = asset.renderSize[1];
      sprite.alpha = preview.allowed ? 0.58 : 0.38;
      if (!preview.allowed) sprite.tint = 0xff_7a_66;
      sprite.label = "palisade-fence-svg-preview";
      this.placementPreviewContainer.addChild(sprite);
      return;
    }

    const identity = this.currentPlayerVisuals.buildingsById.get(
      preview.buildingId
    );
    if (!identity) {
      throw new Error(
        `current player visual registry lacks building ${preview.buildingId}`
      );
    }
    const center = preview.spatial.footprint.length > 0
      ? footprintCenter(preview.spatial.footprint)
      : preview.spatial.anchor;
    const angle = buildingIdentityAngle({
      buildingId: preview.buildingId,
      direction
    });
    const visualScale = buildingIdentityVisualScale(
      preview.buildingId,
      identity.body.logicalSize
    );
    const shadow = spriteFor(
      this.sprites,
      identity.contactShadow,
      center,
      preview.allowed ? 0.22 : 0.12,
      angle,
      visualScale
    );
    const body = spriteFor(
      this.sprites,
      identity.body,
      center,
      preview.allowed ? 0.58 : 0.38,
      angle,
      visualScale
    );
    if (!preview.allowed) {
      body.tint = 0xff_7a_66;
    }
    shadow.label = `v5-building-${preview.buildingId}-preview-shadow`;
    body.label = `v5-building-${preview.buildingId}-preview-body`;
    this.placementPreviewContainer.addChild(shadow, body);
  }

  destroy(): void {
    this.clearGround();
    clearContainer(this.shadowContainer, this.sprites);
    clearContainer(this.identityContainer, this.sprites);
    clearContainer(this.emissiveContainer, this.sprites);
    clearContainer(this.placementPreviewContainer, this.sprites);
    this.sprites.destroy();
  }

  private drawOutpost(
    civilizationSnapshot: CivilizationSnapshot | null
  ): void {
    const identity = outpostIdentity(civilizationSnapshot);
    if (!identity) return;
    const visual = this.currentPlayerVisuals.buildingsById.get(OUTPOST_SETTLEMENT_ID);
    if (!visual) throw new Error(`current player visual registry lacks building ${OUTPOST_SETTLEMENT_ID}`);
    const body = spriteFor(this.sprites, visual.body, identity.position, 1, 0);
    const shadow = spriteFor(this.sprites, visual.contactShadow, identity.position, 1, 0);
    this.shadowContainer.addChild(shadow);
    this.identityContainer.addChild(body);
    if (visual.emissive) {
      this.emissiveContainer.addChild(
        spriteFor(this.sprites, visual.emissive, identity.position, 1, 0)
      );
    }
  }

  private requireAsset(
    assetId: string,
    variant: string,
    pass: V5RuntimeVisualPass,
    topology: string | null = null,
    attachmentVariant: string | null = null
  ): V5RuntimeVisualAsset {
    const exact = this.assetSet.assets.get(
      v5VisualAssetKey(assetId, variant, pass, topology, attachmentVariant)
    );
    if (!exact) {
      throw new Error(
        `V5 visual manifest initialization failed: missing loaded asset ${assetId}/${variant}/${pass}`
      );
    }
    return exact;
  }

  private findAsset(
    assetId: string,
    variant: string,
    pass: V5RuntimeVisualPass,
    topology: string | null = null,
    attachmentVariant: string | null = null
  ): V5RuntimeVisualAsset | null {
    return this.assetSet.assets.get(
      v5VisualAssetKey(assetId, variant, pass, topology, attachmentVariant)
    ) ?? null;
  }

  private requireTopologyAsset(
    assetId: string,
    topology: string,
    pass: V5RuntimeVisualPass
  ): V5RuntimeVisualAsset {
    const normalized = this.assetSet.assets.get(
      v5VisualAssetKey(assetId, "baseline", pass, topology)
    );
    if (normalized) return normalized;
    throw new Error(
      `V5 visual manifest initialization failed: missing loaded topology ${assetId}/${topology}/${pass}`
    );
  }

}

export function buildingIdentityAngle(
  building: Pick<BuildingSnapshot, "buildingId" | "direction">
): number {
  return building.buildingId === "building.logistics.three-phase-splitter" ||
    building.buildingId === "building.logistics.four-phase-splitter"
    ? 0
    : directionAngle(building.direction);
}

export function buildingIdentityVisualScale(
  _buildingId: string,
  _logicalSize: readonly [number, number]
): number {
  // Building identity canvases may intentionally exceed one logical cell so
  // their authored alpha can cross the cell boundary. The frame-data anchor
  // and transparent padding own that composition; a cell clamp would shrink
  // the repaired torch/campfire body a second time.
  return 1;
}

interface V5OutpostIdentity {
  readonly position: GridPosition;
}

function outpostIdentity(
  civilizationSnapshot: CivilizationSnapshot | null
): V5OutpostIdentity | null {
  const settlement = civilizationSnapshot?.settlement;
  if (
    !settlement ||
    settlement.id !== OUTPOST_SETTLEMENT_ID ||
    settlement.definitionId !== OUTPOST_SETTLEMENT_ID ||
    settlement.established !== true ||
    settlement.stageId !== OUTPOST_STAGE_ID
  ) {
    return null;
  }
  return { position: { ...settlement.position } };
}

function sameOutpostIdentity(
  first: V5OutpostIdentity | null,
  second: V5OutpostIdentity | null
): boolean {
  if (!first || !second) return first === second;
  return first.position.x === second.position.x &&
    first.position.y === second.position.y;
}

function footprintCenter(footprint: readonly GridPosition[]): GridPosition {
  const xs = footprint.map(({ x }) => x);
  const ys = footprint.map(({ y }) => y);
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2
  };
}

function spriteFor(
  pool: SpritePool,
  asset: Pick<V5RuntimeVisualAsset, "texture" | "logicalSize" | "anchor">,
  position: GridPosition,
  alpha: number,
  angle: number,
  visualScale = 1
): Sprite {
  const sprite = pool.acquire(asset.texture);
  // Published V5 bodies are authored as pixel art. Keep the atlas sampler
  // nearest so DPR/zoom changes do not introduce a linear-filter blur.
  sprite.texture.source.scaleMode = "nearest";
  const [width, height] = asset.logicalSize;
  sprite.anchor.set(asset.anchor[0], asset.anchor[1]);
  sprite.position.set(
    position.x * CELL_SIZE,
    position.y * CELL_SIZE
  );
  sprite.width = width * visualScale;
  sprite.height = height * visualScale;
  sprite.alpha = alpha;
  sprite.angle = angle;
  return sprite;
}

/**
 * Resource identity is kept as one grid-anchored wrapper so the body remains
 * compatible with existing structure queries without adding a permanent
 * resource badge to the world.
 */
function resourceNodeIdentityFor(
  pool: SpritePool,
  body: Pick<V5RuntimeVisualAsset, "texture" | "logicalSize" | "anchor">,
  resourceNodeId: ResourceNodeSnapshot["resourceNodeId"],
  position: GridPosition,
  visualScale: number
): Container {
  const wrapper = new Container();
  const nodeLabel = resourceNodeId.startsWith("resource-node.")
    ? resourceNodeId.slice("resource-node.".length)
    : resourceNodeId;
  wrapper.label = `v5-resource-node-${nodeLabel}`;
  wrapper.position.set(position.x * CELL_SIZE, position.y * CELL_SIZE);
  wrapper.addChild(spriteFor(pool, body, { x: 0, y: 0 }, 1, 0, visualScale));
  return wrapper;
}

function directionAngle(direction: Direction): number {
  return direction * 90;
}

function groundVariant(seed: number, x: number, y: number): string {
  const value = Math.abs((seed ^ Math.imul(x, 374761393) ^ Math.imul(y, 668265263)) >>> 0);
  return ["base-01", "base-02", "wear-01", "wear-02"][value % 4] ?? "base-01";
}

function clearContainer(container: Container, pool: SpritePool): void {
  for (const child of container.removeChildren()) {
    if (child instanceof Sprite) {
      pool.release(child);
      continue;
    }
    if (child instanceof Container) {
      clearContainer(child, pool);
    }
    child.destroy();
  }
}

function contains(cells: VisibleCells, position: GridPosition): boolean {
  return position.x >= cells.minX &&
    position.x <= cells.maxX &&
    position.y >= cells.minY &&
    position.y <= cells.maxY;
}

function expand(cells: VisibleCells, amount: number): VisibleCells {
  return {
    minX: cells.minX - amount,
    maxX: cells.maxX + amount,
    minY: cells.minY - amount,
    maxY: cells.maxY + amount
  };
}

function gridKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function routeCells(start: GridPosition, end: GridPosition): GridPosition[] {
  const cells: GridPosition[] = [];
  const horizontalStep = Math.sign(end.x - start.x);
  let x = start.x;
  cells.push({ x, y: start.y });
  while (x !== end.x) {
    x += horizontalStep;
    cells.push({ x, y: start.y });
  }
  const verticalStep = Math.sign(end.y - start.y);
  let y = start.y;
  while (y !== end.y) {
    y += verticalStep;
    cells.push({ x: end.x, y });
  }
  return cells;
}

interface RoadTopology {
  readonly kind: "straight" | "corner" | "tee" | "cross" | "end";
  readonly direction: Direction;
}

function roadTopologyAt(
  position: GridPosition,
  cells: ReadonlySet<string>
): RoadTopology {
  const north = cells.has(gridKey({ x: position.x, y: position.y - 1 }));
  const east = cells.has(gridKey({ x: position.x + 1, y: position.y }));
  const south = cells.has(gridKey({ x: position.x, y: position.y + 1 }));
  const west = cells.has(gridKey({ x: position.x - 1, y: position.y }));
  const count = Number(north) + Number(east) + Number(south) + Number(west);
  if (count >= 4) return { kind: "cross", direction: 0 };
  if (count === 3) {
    return {
      kind: "tee",
      direction: north && east && south ? 0 :
        east && south && west ? 1 :
          south && west && north ? 2 : 3
    };
  }
  if (count === 2) {
    if (north && south) return { kind: "straight", direction: 0 };
    if (east && west) return { kind: "straight", direction: 1 };
    return {
      kind: "corner",
      direction: north && east ? 0 :
        east && south ? 1 :
          south && west ? 2 : 3
    };
  }
  if (count === 1) {
    return {
      kind: "end",
      direction: north ? 0 : east ? 1 : south ? 2 : 3
    };
  }
  return { kind: "end", direction: 0 };
}
