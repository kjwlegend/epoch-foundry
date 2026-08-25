import {
  directionFromDelta,
  HUB_POSITION,
  ITEM_PROGRESS_MAX,
  type BuildingSnapshot,
  type CivilizationSnapshot,
  type GridPosition,
  type ResourceNodeSnapshot
} from "@fluxloom/sim";
import type {
  RuntimeEraId
} from "../../application/civilization/era-id";
import {
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION
} from "@fluxloom/content";
import { Container, Graphics, Text } from "pixi.js";
import {
  CELL_SIZE,
  type VisibleCells
} from "../camera/world-camera";
import {
  drawBuildingActivityLayer
} from "./layers/building-layer";
import {
  drawLocalGridLayer
} from "./layers/grid-layer";
import { drawPreviewLayer } from "./layers/preview-layer";
import { drawTutorialLayer } from "./layers/tutorial-layer";
import { queryVisibleBuildings } from "./visible-building-query";
import {
  createWorldDrawState,
  isSameWorldDrawState,
  type WorldDrawState
} from "./world-draw-state";
import type { RenderFrame } from "./world-frame";
import { WORLD_COLORS } from "./world-palette";
import { FirstOperationAnchorLayer } from "./first-operation-anchor-layer";
import {
  drawInspectionFocus
} from "./inspection-focus-drawing";
import {
  buildingSpatialRenderModel,
  buildingFootprintCells,
  maximumBuildingAnchorReach,
  type BuildingRenderCatalog
} from "./building-spatial-render-model";
import {
  projectBeltTopology,
  type BeltRenderMode,
  type BeltExternalInputEdge,
  type BeltTopologySegment
} from "./belt-topology";
import {
  gridFocusData,
  projectGridPresentation,
  type GridPresentationMode,
  type GridPresentationModel
} from "./grid-presentation-model";
import {
  worldSnapshotQueryBounds
} from "./world-snapshot-query";
import {
  MaterialItemMovingLayer,
  movingMaterialItemPosition,
  type MovingMaterialItemDrawCommand
} from "./material-item-layer";
import type { MaterialItemWorldAssetSet } from "./material-item-loader";
import { projectMovingMaterialItems } from "./material-item-projection";
import {
  MaterialItemProjectionHistory
} from "./material-item-continuity";
import {
  clipWorldRenderCoverage,
  expandedWorldRenderCoverage,
  worldCacheTextureResolution,
  worldRenderCoverageContains,
  WORLD_STRUCTURE_OVERSCAN_CELLS
} from "./world-render-coverage";
import { WorldBoundaryLayer } from "./world-boundary-layer";
import type { V5RuntimeVisualAssetSet } from "./v5-runtime-visual-manifest";
import { V5RuntimeVisualLayer } from "./v5-runtime-visual-layer";
import type { V5ConveyorRuntimeAssetSet } from "./v5-conveyor-runtime-manifest";
import type {
  V5HeadquartersInputGateAsset
} from "./v5-headquarters-input-gate-manifest";
import type { CurrentPlayerVisualAssets } from "./v5-current-player-visuals";
import { V5WorldEnvironmentLayer } from "./v5-world-environment-layer";
import { drawV5ObservationGridLayer } from "./v5-world-grid-layer";
import { drawDirectionPortOverlay } from "./direction-port-overlay";
import {
  clearHeadquartersReceivingShell,
  drawHeadquartersReceivingShell,
  projectHeadquartersReceivingShell,
  type HeadquartersReceivingDoorState
} from "./headquarters-receiving-shell-drawing";
import { currentBuildingOutput } from "../../application/building-output-item";
import { LocalLightMaskLayer } from "./local-light-mask-layer";
import type {
  V5FireseedLightingEffectsAssetSet
} from "./v5-fireseed-lighting-effects-manifest";
import { FogOfWarLayer } from "./fog-of-war-layer";
import {
  PalisadeFenceNetworkLayer
} from "./palisade-fence-network-drawing";
import type {
  V5PalisadeFenceRuntimeAssetSet
} from "./v5-palisade-fence-runtime-manifest";

export interface GridPresentationDiagnostics {
  readonly mode: GridPresentationMode;
  readonly focus: string | null;
  readonly localCellCount: number;
}

/**
 * Identity gate bodies sit below the HQ identity. Progress/flow stays above
 * it with the rest of the functional presentation.
 */
export function attachHeadquartersIdentityLayerStack(
  world: Container,
  groundLighting: Container,
  shadows: Container,
  gateBodies: Container,
  fenceNetwork: Container,
  identities: Container,
  emissive: Container,
  flame: Container,
  gateFunctional: Container,
): void {
  world.addChild(
    groundLighting,
    shadows,
    gateBodies,
    fenceNetwork,
    identities,
    emissive,
    flame,
    gateFunctional
  );
}

export class WorldLayers {
  private readonly playableWorld = new Container();
  private readonly groundWorld = new Container();
  private readonly grid = new Graphics();
  private readonly localGrid = new Graphics();
  private readonly materialItems: MaterialItemMovingLayer | null;
  private readonly v5Visuals: V5RuntimeVisualLayer;
  private readonly v5Environment: V5WorldEnvironmentLayer;
  private readonly headquartersGateBodies = new Container();
  private readonly headquartersGateFunctional = new Container();
  private readonly palisadeFenceNetwork: PalisadeFenceNetworkLayer;
  private readonly solarLighting: LocalLightMaskLayer;
  private readonly routeFocus = new Graphics();
  private readonly directionPorts = new Graphics();
  private readonly materialItemHistory =
    new MaterialItemProjectionHistory();
  private readonly activity = new Graphics();
  private readonly firstOperationAnchor =
    new FirstOperationAnchorLayer();
  private readonly resonator = new Graphics();
  private readonly preview = new Graphics();
  private readonly tutorial = new Graphics();
  private readonly fogOfWar = new FogOfWarLayer();
  private readonly worldBoundary = new WorldBoundaryLayer();
  private readonly inspectionFocus = new Graphics();
  private readonly maximumAnchorReach: number;
  private readonly beltProgressPerTick: number;
  private beltTopology:
    ReadonlyMap<string, BeltTopologySegment> = new Map();
  private beltExternalInputs:
    readonly BeltExternalInputEdge[] = [];
  private beltTopologyState: {
    readonly seed: number;
    readonly topologyVersion: number;
    readonly visible: VisibleCells;
    readonly queryBounds: VisibleCells;
    readonly headquartersPosition: GridPosition | null;
  } | null = null;
  private lastDrawState: WorldDrawState | null = null;
  private lastHeadquartersEraId: RuntimeEraId | null = null;
  private gridPresentation: GridPresentationModel | null = null;
  private cacheTextureResolution = 1;
  private lastGroundState: {
    readonly visible: VisibleCells | null;
    readonly seed: number;
    readonly resourceNodesKey: string;
  } | null = null;
  private lastStructuresState: {
    readonly visible: VisibleCells;
    readonly seed: number;
    readonly topologyVersion: number;
    readonly resourceNodesKey: string;
  } | null = null;
  private readonly resonatorCount = new Text({
    text: "0",
    style: {
      fill: WORLD_COLORS.highlight,
      fontFamily: "Azeret Mono Variable, Azeret Mono, monospace",
      fontSize: 10,
      fontWeight: "700"
    }
  });

  constructor(
    private readonly catalog: BuildingRenderCatalog,
    private readonly beltRenderMode: BeltRenderMode,
    materialItemAssets: MaterialItemWorldAssetSet | null,
    v5VisualAssets: V5RuntimeVisualAssetSet,
    currentPlayerVisuals: CurrentPlayerVisualAssets,
    conveyorAssets: V5ConveyorRuntimeAssetSet | null,
    palisadeFenceAssets: V5PalisadeFenceRuntimeAssetSet,
    private readonly headquartersInputGate: V5HeadquartersInputGateAsset,
    lightingEffects: V5FireseedLightingEffectsAssetSet | null
  ) {
    this.solarLighting = new LocalLightMaskLayer(lightingEffects);
    this.maximumAnchorReach =
      maximumBuildingAnchorReach(catalog);
    this.beltProgressPerTick =
      catalog.buildings.find(
        ({ id }) => id === "building.belt"
      )?.stats.progressPerTick ?? 0;
    this.materialItems = materialItemAssets
      ? new MaterialItemMovingLayer(materialItemAssets)
      : null;
    this.v5Visuals = new V5RuntimeVisualLayer(
      v5VisualAssets,
      conveyorAssets,
      palisadeFenceAssets,
      currentPlayerVisuals,
      catalog
    );
    this.palisadeFenceNetwork = new PalisadeFenceNetworkLayer(
      palisadeFenceAssets
    );
    this.v5Environment = new V5WorldEnvironmentLayer();
    this.headquartersGateBodies.label = "v5-headquarters-receiving-gate-bodies";
    this.headquartersGateFunctional.label = "v5-headquarters-receiving-gate-functional";
    this.resonatorCount.anchor.set(0.5);
    this.groundWorld.addChild(
      this.v5Visuals.groundContainer,
      this.v5Environment.container,
      this.v5Visuals.routeContainer
    );
    this.configureStructureCaches(1);
  }

  attachTo(world: Container): void {
    this.playableWorld.label = "playable-world";
    this.playableWorld.addChild(
      this.groundWorld
    );
    attachHeadquartersIdentityLayerStack(
      this.playableWorld,
      this.solarLighting.groundContainer,
      this.v5Visuals.shadowContainer,
      this.headquartersGateBodies,
      this.palisadeFenceNetwork.container,
      this.v5Visuals.identityContainer,
      this.v5Visuals.emissiveContainer,
      this.solarLighting.flameContainer,
      this.headquartersGateFunctional
    );
    this.playableWorld.addChild(
      this.grid,
      this.localGrid,
      this.directionPorts,
      this.routeFocus,
      ...(this.materialItems
        ? [this.materialItems.container]
        : []),
      this.activity,
      this.firstOperationAnchor.container,
      this.resonator,
      this.tutorial,
      this.fogOfWar.container,
      this.inspectionFocus,
      this.v5Visuals.placementPreviewContainer,
      this.preview,
      this.resonatorCount
    );
    world.addChild(this.playableWorld);
    this.worldBoundary.attachTo(world, this.playableWorld);
  }

  draw(
    visible: VisibleCells,
    frame: RenderFrame,
    reducedMotion: boolean
  ): boolean {
    const headquartersEraId = resolveHeadquartersEraId(
      frame.headquartersEraId
    );
    const drawState = createWorldDrawState(
      visible,
      frame,
      reducedMotion
    );
    const resourceNodesKey = resourceNodeDrawKey(
      frame.snapshot.resourceNodes
    );
    const boundaryChanged = this.worldBoundary.draw(
      frame.snapshot.exploration.worldBounds
    );
    const lightingChanged = this.solarLighting.draw(
      visible,
      frame.lighting,
      frame.presentationTimeSeconds,
      reducedMotion
    );
    const fogChanged = this.fogOfWar.draw(
      visible,
      frame.snapshot.exploration
    );
    if (
      this.lastDrawState &&
      isSameWorldDrawState(this.lastDrawState, drawState) &&
      this.lastHeadquartersEraId === headquartersEraId &&
      !this.v5Visuals.needsCivilizationVisualRedraw(
        frame.civilizationSnapshot ?? null
      ) &&
      !lightingChanged &&
      !fogChanged &&
      !boundaryChanged
    ) {
      return false;
    }
    const structuresChanged =
      !this.lastStructuresState ||
      !sameStructuresState(
        this.lastStructuresState,
        visible,
        frame.snapshot.seed,
        frame.snapshot.topologyVersion,
        resourceNodesKey
      ) ||
      this.lastHeadquartersEraId !== headquartersEraId ||
      this.v5Visuals.needsCivilizationVisualRedraw(
        frame.civilizationSnapshot ?? null
      );
    const structureCoverage = structuresChanged
      ? expandedWorldRenderCoverage(
          visible,
          WORLD_STRUCTURE_OVERSCAN_CELLS
        )
      : this.lastStructuresState!.visible;
    const visibleBuildings = queryVisibleBuildings(
      frame.snapshot.buildings,
      structureCoverage,
      {
        occupiedCells: (building) =>
          buildingFootprintCells(building, this.catalog),
        maximumAnchorReach: this.maximumAnchorReach
      }
    );
    const beltTopology = this.resolveBeltTopology(
      structureCoverage,
      frame
    );
    const gridPresentation = projectGridPresentation(
      visible,
      frame.preview
    );
    const playableVisible = clipWorldRenderCoverage(
      visible,
      frame.snapshot.exploration.worldBounds
    );
    const groundChanged =
      !this.lastGroundState ||
      !sameGroundState(
        this.lastGroundState,
        playableVisible,
        frame.snapshot.seed,
        resourceNodesKey
      ) ||
      boundaryChanged;
    const v5RoutesChanged =
      !this.lastStructuresState ||
      this.lastStructuresState.topologyVersion !==
        frame.snapshot.topologyVersion;
    if (groundChanged || v5RoutesChanged) {
      const groundCoverage = clipWorldRenderCoverage(
        expandedWorldRenderCoverage(visible),
        frame.snapshot.exploration.worldBounds
      );
      if (groundCoverage) {
        this.v5Visuals.drawGround(
          groundCoverage,
          frame.snapshot.seed,
          frame.snapshot.resourceNodes,
          beltTopology
        );
        this.v5Environment.draw(
          groundCoverage,
          frame.snapshot.seed,
          frame.snapshot.resourceNodes,
          beltTopology
        );
        const observationGrid = projectGridPresentation(
          groundCoverage,
          frame.preview
        ).observation;
        drawV5ObservationGridLayer(
          this.grid,
          groundCoverage,
          observationGrid
        );
      } else {
        this.v5Visuals.clearGround();
        this.v5Environment.clear();
        this.grid.clear();
      }
      this.lastGroundState = {
        visible: groundCoverage,
        seed: frame.snapshot.seed,
        resourceNodesKey
      };
    }
    if (structuresChanged) {
      this.palisadeFenceNetwork.draw(visibleBuildings);
      this.v5Visuals.drawStructures(
        visibleBuildings,
        headquartersEraId,
        frame.snapshot.resourceNodes,
        beltTopology,
        frame.civilizationSnapshot ?? null
      );
      this.v5Visuals.shadowContainer.updateCacheTexture();
      this.v5Visuals.identityContainer.updateCacheTexture();
      this.v5Visuals.emissiveContainer.updateCacheTexture();
      this.lastStructuresState = {
        visible: structureCoverage,
        seed: frame.snapshot.seed,
        topologyVersion: frame.snapshot.topologyVersion,
        resourceNodesKey
      };
      this.lastHeadquartersEraId = headquartersEraId;
    }
    drawLocalGridLayer(this.localGrid, gridPresentation.local);
    const headquartersPosition =
      frame.civilizationSnapshot?.headquarters.position ?? null;
    const hubSelected = headquartersPosition !== null &&
      frame.selectedPosition !== null &&
      samePosition(frame.selectedPosition, headquartersPosition);
    drawDirectionPortOverlay(
      this.directionPorts,
      visibleBuildings,
      this.catalog,
      frame.selectedPosition,
      {
        timeSeconds: frame.presentationTimeSeconds,
        reducedMotion
      }
    );
    drawHeadquartersReceiverOverlay(
      this.headquartersGateBodies,
      this.headquartersGateFunctional,
      visibleBuildings,
      this.catalog,
      frame.civilizationSnapshot ?? null,
      hubSelected,
      this.headquartersInputGate
    );
    this.gridPresentation = gridPresentation;
    // Published V5 identity bodies and the Preact inspector are the only
    // selection surfaces. Clear the retired route/radial world layer so a
    // click never creates an A/B/C ring of world chrome behind the panel.
    this.routeFocus.clear();
    const movingMaterialPresentation = {
      simulationSeed: frame.snapshot.seed,
      presentationTimeSeconds: frame.presentationTimeSeconds,
      simulationTick: frame.snapshot.tick,
      beltProgressPerTick: this.beltProgressPerTick,
      simulationPaused: frame.simulationPaused,
      reducedMotion
    } as const;
    const projectedMaterialItems = projectMovingMaterialItems(
      visibleBuildings,
      beltTopology,
      this.beltRenderMode,
      false,
      movingMaterialPresentation,
      this.materialItemHistory
    );
    const movingMaterialItems = projectHeadquartersMaterialIngress(
      projectedMaterialItems,
      visibleBuildings,
      this.catalog,
      frame.civilizationSnapshot ?? null
    );
    this.materialItems?.draw(movingMaterialItems);
    const movingMaterialItemsByInstanceId = new Map(
      movingMaterialItems.map((item) => [
        item.itemInstanceId,
        item
      ])
    );
    drawBuildingActivityLayer(
      this.activity,
      visibleBuildings,
      this.catalog,
      frame.selectedPosition,
      reducedMotion,
      beltTopology,
      this.beltRenderMode,
      (itemId) => !this.materialItems?.hasAsset(itemId),
      movingMaterialPresentation,
      movingMaterialItemsByInstanceId
    );
    this.firstOperationAnchor.draw(
      frame.snapshot.buildings,
      frame.selectedPosition,
      false
    );
    // The published HQ body replaces the retired persistent compass/glyph.
    // Keep functional ports/diagnostics in their dedicated layer; no radial
    // analyzer or world progress dial is shown on selection.
    this.resonator.clear();
    drawTutorialLayer(
      this.tutorial,
      visible,
      frame.snapshot,
      visibleBuildings,
      frame.tutorialStepId,
      {
        timeSeconds: frame.presentationTimeSeconds,
        reducedMotion
      }
    );
    drawInspectionFocus(
      this.inspectionFocus,
      frame.inspectionFocusPosition,
      frame.selectedPosition
    );
    this.v5Visuals.drawBuildingPlacementPreview(
      frame.hovered ? frame.preview : null,
      frame.selectedDirection
    );
    drawPreviewLayer(
      this.preview,
      frame,
      this.beltRenderMode,
      this.beltExternalInputs,
    );
    this.lastDrawState = drawState;
    return true;
  }

  setCameraZoom(zoom: number): boolean {
    const anchorChanged = this.firstOperationAnchor.setCameraZoom(zoom);
    const resolution = worldCacheTextureResolution(zoom);
    const resolutionChanged =
      Math.abs(resolution - this.cacheTextureResolution) > 0.000_001;
    if (!resolutionChanged) {
      return anchorChanged;
    }
    this.cacheTextureResolution = resolution;
    this.configureStructureCaches(resolution);
    return true;
  }

  private configureStructureCaches(resolution: number): void {
    for (const container of [
      this.v5Visuals.shadowContainer,
      this.v5Visuals.identityContainer,
      this.v5Visuals.emissiveContainer
    ]) {
      container.cacheAsTexture({
        resolution,
        antialias: false
      });
    }
  }

  gridDiagnostics(): GridPresentationDiagnostics {
    const presentation = this.gridPresentation;
    return {
      mode: presentation?.mode ?? "observe",
      focus: presentation ? gridFocusData(presentation) : null,
      localCellCount: presentation?.local?.cells.length ?? 0
    };
  }

  destroy(): void {
    this.materialItems?.destroy();
    this.palisadeFenceNetwork.destroy();
    this.v5Visuals.destroy();
  }

  private resolveBeltTopology(
    visible: VisibleCells,
    frame: RenderFrame
  ): ReadonlyMap<string, BeltTopologySegment> {
    const state = this.beltTopologyState;
    const queryBounds = worldSnapshotQueryBounds(visible);
    if (
      !state ||
      state.seed !== frame.snapshot.seed ||
      state.topologyVersion !==
        frame.snapshot.topologyVersion ||
      !sameOptionalPosition(
        state.headquartersPosition,
        frame.civilizationSnapshot?.headquarters.position ?? null
      ) ||
      !sameVisibleCells(state.visible, visible) ||
      !sameVisibleCells(state.queryBounds, queryBounds)
    ) {
      this.beltExternalInputs = this.externalBeltInputs(
        frame.snapshot.buildings,
        frame.civilizationSnapshot ?? null
      );
      this.beltTopology = projectBeltTopology(
        frame.snapshot.buildings,
        this.beltExternalInputs
      );
      this.beltTopologyState = {
        seed: frame.snapshot.seed,
        topologyVersion: frame.snapshot.topologyVersion,
        visible: { ...visible },
        queryBounds: { ...queryBounds },
        headquartersPosition:
          frame.civilizationSnapshot?.headquarters.position
            ? { ...frame.civilizationSnapshot.headquarters.position }
            : null
      };
    }
    return this.beltTopology;
  }

  private externalBeltInputs(
    buildings: readonly BuildingSnapshot[],
    civilization: CivilizationSnapshot | null
  ): readonly BeltExternalInputEdge[] {
    const edges: BeltExternalInputEdge[] = [];
    for (const building of buildings) {
      if (building.kind === "belt") continue;
      const spatial = buildingSpatialRenderModel(
        building,
        this.catalog
      );
      for (const port of spatial.portTargets) {
        if (port.kind !== "output") continue;
        const emitter = spatial.footprint.find(
          (cell) =>
            Math.abs(cell.x - port.position.x) +
              Math.abs(cell.y - port.position.y) ===
            1
        );
        if (!emitter) continue;
        const incomingSide = directionFromDelta(
          emitter.x - port.position.x,
          emitter.y - port.position.y
        );
        if (incomingSide === null) continue;
        edges.push({
          targetPosition: { ...port.position },
          incomingSide
        });
      }
    }
    const headquartersSurface =
      headquartersReceiverSurface(civilization);
    if (!headquartersSurface) return edges;
    const receiverKeys = new Set(
      headquartersSurface.positions.map(positionKey)
    );
    for (const building of buildings) {
      if (building.kind !== "belt") continue;
      const spatial = buildingSpatialRenderModel(
        building,
        this.catalog
      );
      const output = spatial.portTargets.find(
        (port) => port.kind === "output"
      );
      if (
        !output ||
        !receiverKeys.has(positionKey(output.position))
      ) {
        continue;
      }
      edges.push({
        sourcePosition: { ...building.position },
        targetPosition: { ...output.position },
        outputConnection: "hub"
      });
    }
    return edges;
  }

  headquartersVisualStatus() {
    return this.v5Visuals.headquartersVisualStatus();
  }

}

interface HeadquartersReceiverSurface {
  readonly anchor: GridPosition;
  readonly positions: readonly GridPosition[];
}

function headquartersReceiverSurface(
  civilization: CivilizationSnapshot | null
): HeadquartersReceiverSurface | null {
  if (!civilization) return null;
  const definition =
    MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition.headquarters;
  if (definition.buildingId !== civilization.headquarters.buildingId) {
    return null;
  }
  const anchor = civilization.headquarters.position;
  return {
    anchor: { ...anchor },
    positions: definition.footprint.map((offset) => ({
      x: anchor.x + offset.x,
      y: anchor.y + offset.y
    }))
  };
}

function drawHeadquartersReceiverOverlay(
  identityContainer: Container,
  functionalContainer: Container,
  buildings: readonly BuildingSnapshot[],
  catalog: BuildingRenderCatalog,
  civilization: CivilizationSnapshot | null,
  selected: boolean,
  inputGate: V5HeadquartersInputGateAsset
): void {
  clearHeadquartersReceivingShell(identityContainer, functionalContainer);
  const receiver = headquartersReceiverSurface(civilization);
  if (!receiver) return;
  drawHeadquartersReceivingShell(
    identityContainer,
    functionalContainer,
    projectHeadquartersReceivingShell(
      receiver.anchor.x * CELL_SIZE,
      receiver.anchor.y * CELL_SIZE,
      headquartersDoorStates(
        receiver,
        buildings,
        catalog
      )
    ),
    selected,
    inputGate
  );
}

function headquartersDoorStates(
  surface: HeadquartersReceiverSurface,
  buildings: readonly BuildingSnapshot[],
  catalog: BuildingRenderCatalog
): readonly HeadquartersReceivingDoorState[] {
  const stateByPosition = new Map<
    string,
    HeadquartersReceivingDoorState
  >(
    surface.positions.map((position) => [
      positionKey(position),
      {
        position: { ...position },
        connected: false,
        receivingProgress: null
      } satisfies HeadquartersReceivingDoorState
    ])
  );
  for (const building of buildings) {
    const spatial = buildingSpatialRenderModel(building, catalog);
    const output = spatial.portTargets.find((port) => port.kind === "output");
    if (!output) continue;
    const state = stateByPosition.get(positionKey(output.position));
    if (!state) continue;
    const emitter = spatial.footprint.find(
      (cell) =>
        Math.abs(cell.x - output.position.x) +
          Math.abs(cell.y - output.position.y) ===
        1
    );
    const facing = emitter
      ? directionFromDelta(
          emitter.x - output.position.x,
          emitter.y - output.position.y
        )
      : null;
    const item = currentBuildingOutput(building);
    stateByPosition.set(positionKey(output.position), {
      position: state.position,
      connected: true,
      ...(facing === null ? {} : { facing }),
      receivingProgress: item
        ? item.progress / ITEM_PROGRESS_MAX
        : null
    });
  }
  return [...stateByPosition.values()];
}

function projectHeadquartersMaterialIngress(
  commands: readonly MovingMaterialItemDrawCommand[],
  buildings: readonly BuildingSnapshot[],
  catalog: BuildingRenderCatalog,
  civilization: CivilizationSnapshot | null
): readonly MovingMaterialItemDrawCommand[] {
  const surface = headquartersReceiverSurface(civilization);
  if (!surface) return commands;
  const receiverKeys = new Set(surface.positions.map(positionKey));
  const ingressByItemInstanceId = new Map<
    number,
    { readonly target: GridPosition; readonly progress: number }
  >();
  for (const building of buildings) {
    const item = currentBuildingOutput(building);
    if (!item) continue;
    const output = buildingSpatialRenderModel(building, catalog)
      .portTargets.find((port) => port.kind === "output");
    if (!output || !receiverKeys.has(positionKey(output.position))) continue;
    ingressByItemInstanceId.set(item.id, {
      target: output.position,
      progress: clamp01(item.progress / ITEM_PROGRESS_MAX)
    });
  }
  return commands.map((command) => {
    const ingress = ingressByItemInstanceId.get(command.itemInstanceId);
    if (!ingress || ingress.progress <= 0.52) return command;
    const amount = smoothstep01((ingress.progress - 0.52) / 0.48);
    const start = command.position ?? movingMaterialItemPosition(
      command.centerX,
      command.centerY,
      command.direction,
      command.progress
    );
    const target = [
      ingress.target.x * CELL_SIZE,
      ingress.target.y * CELL_SIZE
    ] as const;
    return {
      ...command,
      position: [
        start[0] + (target[0] - start[0]) * amount,
        start[1] + (target[1] - start[1]) * amount
      ],
      alpha: 1 - amount * 0.78,
      scale: 1 - amount * 0.5
    };
  });
}

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function smoothstep01(value: number): number {
  const normalized = clamp01(value);
  return normalized * normalized * (3 - 2 * normalized);
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function sameGroundState(
  previous: {
    readonly visible: VisibleCells | null;
    readonly seed: number;
    readonly resourceNodesKey: string;
  },
  visible: VisibleCells | null,
  seed: number,
  resourceNodesKey: string
): boolean {
  const coverageMatches = previous.visible && visible
    ? worldRenderCoverageContains(previous.visible, visible)
    : previous.visible === visible;
  return (
    previous.seed === seed &&
    previous.resourceNodesKey === resourceNodesKey &&
    coverageMatches
  );
}

function resolveHeadquartersEraId(
  injected: RenderFrame["headquartersEraId"]
): RuntimeEraId | null {
  return injected ?? null;
}

function sameStructuresState(
  previous: {
    readonly visible: VisibleCells;
    readonly seed: number;
    readonly topologyVersion: number;
    readonly resourceNodesKey: string;
  },
  visible: VisibleCells,
  seed: number,
  topologyVersion: number,
  resourceNodesKey: string
): boolean {
  return (
    previous.seed === seed &&
    previous.topologyVersion === topologyVersion &&
    previous.resourceNodesKey === resourceNodesKey &&
    worldRenderCoverageContains(previous.visible, visible)
  );
}

export function resourceNodeDrawKey(
  resourceNodes: readonly Pick<
    ResourceNodeSnapshot,
    "resourceNodeId" | "position"
  >[]
): string {
  return resourceNodes
    .map(({ resourceNodeId, position }) =>
      `${resourceNodeId}@${position.x},${position.y}`
    )
    .sort()
    .join("|");
}

function sameVisibleCells(
  previous: VisibleCells,
  visible: VisibleCells
): boolean {
  return (
    previous.minX === visible.minX &&
    previous.maxX === visible.maxX &&
    previous.minY === visible.minY &&
    previous.maxY === visible.maxY
  );
}

function sameOptionalPosition(
  first: GridPosition | null,
  second: GridPosition | null
): boolean {
  if (!first || !second) return first === second;
  return samePosition(first, second);
}

function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}
