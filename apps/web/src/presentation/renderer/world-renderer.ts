import { CONTENT_CATALOG } from "@fluxloom/content";
import type {
  GridPosition,
  ResourceNodeSnapshot
} from "@fluxloom/sim";
import {
  Application,
  Container
} from "pixi.js";
import {
  CELL_SIZE,
  WorldCamera,
  type CameraTransform,
  type CameraViewport,
  type VisibleCells
} from "../camera/world-camera";
import { WORLD_COLORS } from "./world-palette";
import type { RenderFrame } from "./world-frame";
import { WorldLayers } from "./world-layers";
import type { WorldRenderSurface } from "./world-render-surface";
import type {
  BuildingRenderCatalog
} from "./building-spatial-render-model";
import type {
  BeltRenderMode
} from "./belt-topology";
import type { MaterialItemWorldAssetSet } from "./material-item-loader";
import type { V5RuntimeVisualAssetSet } from "./v5-runtime-visual-manifest";
import type { V5ConveyorRuntimeAssetSet } from "./v5-conveyor-runtime-manifest";
import type {
  V5PalisadeFenceRuntimeAssetSet
} from "./v5-palisade-fence-runtime-manifest";
import type {
  V5HeadquartersInputGateAsset
} from "./v5-headquarters-input-gate-manifest";
import type { CurrentPlayerVisualAssets } from "./v5-current-player-visuals";
import type {
  V5FireseedLightingEffectsAssetSet
} from "./v5-fireseed-lighting-effects-manifest";
import {
  worldSnapshotQueryBounds
} from "./world-snapshot-query";
import {
  RESOURCE_NODE_IDENTITY_VISUAL_SCALE
} from "./v5-runtime-visual-layer";
import {
  coreKeybindingAriaShortcuts,
  DEFAULT_CORE_KEYBINDINGS,
  type CoreKeyBindings
} from "../../application/input/core-keybindings";

/**
 * Pixi owns presentation resources only. Gameplay enters as immutable snapshots,
 * while camera and drawing responsibilities live in dedicated collaborators.
 */
export class WorldRenderer implements WorldRenderSurface {
  readonly canvas: HTMLCanvasElement;

  private readonly world = new Container();
  private readonly camera: WorldCamera;
  private readonly layers: WorldLayers;
  private readonly reducedMotion =
    window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches ?? false;
  private lastCameraTransform: CameraTransform | null = null;
  private inputViewport: CameraViewport | null = null;
  private surfaceDirty = true;
  private destroyed = false;
  private lastResourceNodes: readonly ResourceNodeSnapshot[] = [];

  private constructor(
    private readonly app: Application,
    private readonly host: HTMLElement,
    catalog: BuildingRenderCatalog,
    beltRenderMode: BeltRenderMode,
    v5VisualAssets: V5RuntimeVisualAssetSet,
    private readonly currentPlayerVisuals: CurrentPlayerVisualAssets,
    materialItemAssets: MaterialItemWorldAssetSet | null,
    conveyorAssets: V5ConveyorRuntimeAssetSet | null,
    palisadeFenceAssets: V5PalisadeFenceRuntimeAssetSet,
    headquartersInputGate: V5HeadquartersInputGateAsset,
    lightingEffects: V5FireseedLightingEffectsAssetSet | null,
    private readonly releaseAssets: () => void
  ) {
    this.canvas = app.canvas;
    this.canvas.dataset.reducedMotion = String(this.reducedMotion);
    this.camera = new WorldCamera(
      host.clientWidth,
      host.clientHeight
    );
    this.layers = new WorldLayers(
      catalog,
      beltRenderMode,
      materialItemAssets,
      v5VisualAssets,
      currentPlayerVisuals,
      conveyorAssets,
      palisadeFenceAssets,
      headquartersInputGate,
      lightingEffects
    );

    this.canvas.style.display = "block";
    this.canvas.style.width = "100%";
    this.canvas.style.height = "100%";
    this.canvas.style.touchAction = "none";
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute("aria-label", "Epoch Foundry factory canvas");
    this.setKeyboardShortcuts(DEFAULT_CORE_KEYBINDINGS);

    this.layers.attachTo(this.world);
    this.app.stage.addChild(this.world);
    this.host.appendChild(this.canvas);
    this.syncSize();
    this.camera.reset(
      this.host.clientWidth,
      this.host.clientHeight
    );
    this.applyCameraTransform();
  }

  static async create(
    host: HTMLElement,
    v5VisualAssets: V5RuntimeVisualAssetSet,
    headquartersInputGate: V5HeadquartersInputGateAsset,
    currentPlayerVisuals: CurrentPlayerVisualAssets,
    palisadeFenceAssets: V5PalisadeFenceRuntimeAssetSet,
    catalog: BuildingRenderCatalog = CONTENT_CATALOG,
    beltRenderMode: BeltRenderMode = "continuous-v1",
    materialItemAssets: MaterialItemWorldAssetSet | null = null,
    conveyorAssets: V5ConveyorRuntimeAssetSet | null = null,
    lightingEffects: V5FireseedLightingEffectsAssetSet | null = null,
    releaseAssets: () => void = () => undefined
  ): Promise<WorldRenderer> {
    const app = new Application();
    await app.init({
      width: Math.max(1, host.clientWidth),
      height: Math.max(1, host.clientHeight),
      autoDensity: true,
      resolution: Math.min(window.devicePixelRatio || 1, 2),
      antialias: true,
      useBackBuffer: true,
      backgroundColor: WORLD_COLORS.field,
      preference: "webgl",
      powerPreference: "high-performance",
      autoStart: false
    });
    return new WorldRenderer(
      app,
      host,
      catalog,
      beltRenderMode,
      v5VisualAssets,
      currentPlayerVisuals,
      materialItemAssets,
      conveyorAssets,
      palisadeFenceAssets,
      headquartersInputGate,
      lightingEffects,
      releaseAssets
    );
  }

  setAccessibilityLabel(label: string): void {
    this.canvas.setAttribute("aria-label", label);
  }

  setKeyboardShortcuts(bindings: CoreKeyBindings): void {
    this.canvas.setAttribute(
      "aria-keyshortcuts",
      coreKeybindingAriaShortcuts(bindings)
    );
  }

  render(frame: RenderFrame): void {
    if (this.destroyed) return;
    this.lastResourceNodes = frame.snapshot.resourceNodes;
    this.canvas.dataset.headquartersEraId =
      frame.headquartersEraId ?? "unavailable";
    this.syncSize();
    const resized = this.surfaceDirty;
    const cameraChanged = this.applyCameraTransform();
    const screenSpaceScaleChanged =
      this.layers.setCameraZoom(
        this.lastCameraTransform?.zoom ?? 1
      );
    const layersChanged = this.layers.draw(
      this.visibleCells(),
      frame,
      this.reducedMotion
    );
    const headquartersVisual = this.layers.headquartersVisualStatus();
    this.canvas.dataset.headquartersVisualStatus =
      headquartersVisual.exactMatch ? "exact" : "unavailable";
    this.canvas.dataset.headquartersVisualDiagnostic =
      headquartersVisual.diagnostic ?? "none";
    this.canvas.dataset.headquartersVisualAssetId =
      headquartersVisual.visual?.assetId ?? "unavailable";
    this.canvas.dataset.headquartersVisualFootprint =
      headquartersVisual.visual?.footprint.join("x") ?? "unavailable";
    this.canvas.dataset.headquartersVisualLogicalSize =
      headquartersVisual.visual?.body.logicalSize.join("x") ?? "unavailable";
    this.canvas.dataset.headquartersVisualAnchor =
      headquartersVisual.visual?.body.anchor.join(",") ?? "unavailable";
    this.syncGridDiagnostics();
    if (
      resized ||
      cameraChanged ||
      screenSpaceScaleChanged ||
      layersChanged
    ) {
      this.app.render();
      this.surfaceDirty = false;
      this.canvas.dataset.worldReady = "true";
    }
  }

  visibleWorldBounds(): VisibleCells {
    if (!this.destroyed) this.syncSize();
    return this.visibleCells();
  }

  snapshotQueryBounds(): VisibleCells {
    if (!this.destroyed) this.syncSize();
    return worldSnapshotQueryBounds(this.visibleCells());
  }

  screenToGrid(
    clientX: number,
    clientY: number
  ): GridPosition {
    return this.camera.screenToGrid(
      clientX,
      clientY,
      this.cameraViewport()
    );
  }

  screenToResourceNodeHit(
    clientX: number,
    clientY: number
  ): GridPosition | null {
    if (this.destroyed) return null;
    const point = this.camera.screenToWorld(
      clientX,
      clientY,
      this.cameraViewport()
    );
    const hits = this.lastResourceNodes.flatMap((node) => {
      const visual = this.currentPlayerVisuals.resourceNodes.get(
        node.resourceNodeId
      );
      if (!visual) return [];
      const [logicalWidth, logicalHeight] = visual.body.logicalSize;
      const [anchorX, anchorY] = visual.body.anchor;
      const width = logicalWidth * RESOURCE_NODE_IDENTITY_VISUAL_SCALE;
      const height = logicalHeight * RESOURCE_NODE_IDENTITY_VISUAL_SCALE;
      const originX = node.position.x * CELL_SIZE;
      const originY = node.position.y * CELL_SIZE;
      if (
        point.x < originX - width * anchorX ||
        point.x > originX + width * (1 - anchorX) ||
        point.y < originY - height * anchorY ||
        point.y > originY + height * (1 - anchorY)
      ) {
        return [];
      }
      return [{
        position: node.position,
        distanceSquared:
          (point.x - originX) ** 2 + (point.y - originY) ** 2
      }];
    });
    hits.sort((first, second) =>
      first.distanceSquared - second.distanceSquared ||
      first.position.y - second.position.y ||
      first.position.x - second.position.x
    );
    return hits[0] ? { ...hits[0].position } : null;
  }

  panByScreen(dx: number, dy: number): void {
    if (
      this.destroyed ||
      !Number.isFinite(dx) ||
      !Number.isFinite(dy)
    ) {
      return;
    }
    this.camera.panByScreen(dx, dy, this.cameraViewport());
  }

  zoomAt(
    clientX: number,
    clientY: number,
    factor: number
  ): void {
    if (
      this.destroyed ||
      !Number.isFinite(factor) ||
      factor <= 0
    ) {
      return;
    }
    this.camera.zoomAt(
      clientX,
      clientY,
      factor,
      this.cameraViewport()
    );
  }

  setCameraView(
    center: GridPosition,
    zoom = this.lastCameraTransform?.zoom ?? 1
  ): void {
    if (this.destroyed) return;
    this.camera.setView(center, zoom);
    this.surfaceDirty = true;
  }

  resetCamera(): void {
    if (this.destroyed) return;
    this.camera.reset(
      this.host.clientWidth,
      this.host.clientHeight
    );
    this.syncSize();
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.layers.destroy();
    this.app.destroy(
      { removeView: true },
      { children: true }
    );
    this.releaseAssets();
  }

  private syncSize(): void {
    const width = Math.max(
      1,
      Math.round(
        this.host.clientWidth ||
          this.canvas.clientWidth ||
          1
      )
    );
    const height = Math.max(
      1,
      Math.round(
        this.host.clientHeight ||
          this.canvas.clientHeight ||
          1
      )
    );
    if (
      this.app.screen.width !== width ||
      this.app.screen.height !== height
    ) {
      this.app.renderer.resize(width, height);
      this.inputViewport = null;
      this.surfaceDirty = true;
    }
  }

  private applyCameraTransform(): boolean {
    const transform = this.camera.transform(
      this.app.screen.width,
      this.app.screen.height
    );
    if (
      this.lastCameraTransform?.zoom === transform.zoom &&
      this.lastCameraTransform.worldX === transform.worldX &&
      this.lastCameraTransform.worldY === transform.worldY
    ) {
      return false;
    }
    this.world.scale.set(transform.zoom);
    this.world.position.set(
      transform.worldX,
      transform.worldY
    );
    this.canvas.dataset.worldZoom = String(transform.zoom);
    this.canvas.dataset.worldX = String(transform.worldX);
    this.canvas.dataset.worldY = String(transform.worldY);
    const center = this.camera.centerInCells();
    this.canvas.dataset.cameraCellX = String(center.x);
    this.canvas.dataset.cameraCellY = String(center.y);
    this.canvas.dataset.screenWidth = String(this.app.screen.width);
    this.canvas.dataset.screenHeight = String(
      this.app.screen.height
    );
    this.lastCameraTransform = transform;
    return true;
  }

  private cameraViewport(): CameraViewport {
    if (this.inputViewport) return this.inputViewport;
    const rect = this.canvas.getBoundingClientRect();
    this.inputViewport = {
      screenWidth: this.app.screen.width,
      screenHeight: this.app.screen.height,
      clientLeft: rect.left,
      clientTop: rect.top,
      clientWidth: rect.width,
      clientHeight: rect.height
    };
    return this.inputViewport;
  }

  private syncGridDiagnostics(): void {
    const diagnostics = this.layers.gridDiagnostics();
    this.canvas.dataset.gridMode = diagnostics.mode;
    this.canvas.dataset.gridLocalCellCount = String(
      diagnostics.localCellCount
    );
    if (diagnostics.focus) {
      this.canvas.dataset.gridFocus = diagnostics.focus;
    } else {
      delete this.canvas.dataset.gridFocus;
    }
  }

  private visibleCells(): VisibleCells {
    return this.camera.visibleCells(
      this.app.screen.width,
      this.app.screen.height
    );
  }
}

export type { RenderFrame };
