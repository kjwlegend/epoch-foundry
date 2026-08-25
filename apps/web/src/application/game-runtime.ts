import {
  CONTENT_CATALOG,
  MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  FIRESEED_LIGHTING_PRESENTATION_V1,
  SOLAR_CALENDAR_V1,
  type ContentCatalog
} from "@fluxloom/content";
import {
  TICKS_PER_SECOND,
  resolveBuildingSpatialLayout,
  type CivilizationEventEnvelope,
  type CivilizationSnapshot,
  type BuildingRecipeSelectionResult,
  type ConstructionProjectId,
  type GridBounds,
  type GridPosition,
  type WorldExplorationSnapshot,
  type TechnologyCommandResult,
  type TechnologyId,
  type TutorialAction
} from "@fluxloom/sim";
import {
  BuildController,
  type BuildActionResult,
  type BuildPreview
} from "./controllers/build-controller";
import {
  buildingShortcut
} from "./controllers/build-catalog";
import {
  isOperationSelection,
  operationSelection,
  type DemolishAreaPreview,
  type ToolSelection
} from "./controllers/build-tool-model";
import {
  buildPreviewNotice
} from "./controllers/build-tool-notices";
import { InspectionController } from "./controllers/inspection-controller";
import {
  projectLocalFlowDiagnostic
} from "./inspection/local-flow-diagnostic";
import {
  projectSplitterFlowDiagnostic
} from "./inspection/splitter-flow-diagnostic";
import { ProgressionPresenter } from "./progression/progression-presenter";
import {
  GameSession,
  type LoadedGameSession,
  type SessionLoadStatus
} from "./session/game-session";
import {
  LEGACY_V7_SIMULATION_PROFILE,
  type SimulationPersistenceProfile
} from "./session/save-exchange";
import type { SaveOperationOutcome } from "./session/save-management-controller";
import { RuntimeSaveActions } from "./session/runtime-save-actions";
import { TutorialCoordinator } from "./tutorial/tutorial-coordinator";
import {
  PlayerPreferencesController
} from "./preferences/player-preferences-controller";
import {
  notice,
  type RuntimeNotice
} from "./runtime-notice";
import type { Locale } from "../localization/messages";
import type {
  CoreKeyAction,
  CoreKeyBindings
} from "./input/core-keybindings";
import type { RenderProfile } from "./preferences/browser-preferences-adapter";
import {
  WorldInputController,
  type WorldInputActions
} from "../presentation/input/world-input-controller";
import { CELL_SIZE } from "../presentation/camera/world-camera";
import {
  type RenderFrame
} from "../presentation/renderer/world-renderer";
import type {
  WorldRenderSurface
} from "../presentation/renderer/world-render-surface";
import {
  createWorldRenderer
} from "../presentation/renderer/world-renderer-factory";
import {
  listenForFirstAudioGesture
} from "../presentation/audio/audio-gesture-gate";
import { SynthAudio } from "../presentation/audio/synth-audio";
import {
  loadGeneralBackgroundMusicManifest
} from "../presentation/audio/general-background-music-manifest";
import type {
  RuntimeCivilizationCommandOutcome,
  RuntimeCivilizationFailure,
  RuntimeCivilizationView,
  RuntimeMinimapResource,
  RuntimeMinimapStructure,
  RuntimeMinimapView,
  RuntimeView
} from "./runtime-view";
import {
  NEW_PLAY_SLOT_NAME,
  type PlayEntryIntent
} from "../bootstrap/play-entry-intent";
import { RuntimeLoop } from "./runtime-loop";
import { RuntimeSystemController } from "./runtime-system-controller";
import {
  isVisualQaCaptureMode,
  markVisualQaReady,
  visualQaFocusPosition
} from "./visual-qa/visual-qa-mode";
import {
  CLOSED_ASSET_MODULE_PROJECTION,
  buildingKey,
  type AssetAuthoritativeEdge,
  type AssetProjectionCaches,
  type AssetProjectionInput,
  type RuntimeAssetModuleProjection
} from "./assets/asset-module-model";
import { projectAssetModule } from "./assets/asset-module-projection";
import { readAssetModulePreferences } from "./assets/asset-module-preferences";
import { projectSolarCalendar } from "./solar-calendar-view-model";
import { projectLightingPresentation } from "./lighting-presentation-model";
import {
  AchievementCompletionQueue
} from "./achievements/achievement-completion-queue";
import {
  readHeadquartersStockpileView
} from "./stockpile/headquarters-stockpile-runtime-adapter";
import {
  projectBuildFunding
} from "./stockpile/headquarters-stockpile-view";
import {
  runtimeLoadingProgress,
  type RuntimeLoadingProgressListener
} from "./runtime-loading-progress";

export type { RuntimeView } from "./runtime-view";

type Listener = (view: RuntimeView) => void;

const MVP_CIVILIZATION_DEFINITION =
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition
    .definition;

export interface GameRuntimeCreateDependencies {
  readonly catalog?: ContentCatalog;
  readonly loadSession?: () => Promise<LoadedGameSession>;
  /** Explicit composition choice; unspecified runtime paths remain V7. */
  readonly profile?: SimulationPersistenceProfile;
  readonly createPreferences?:
    () => PlayerPreferencesController;
  /** Test/embedding seam; production uses the published world renderer. */
  readonly createRenderer?: typeof createWorldRenderer;
  readonly playEntryIntent?: PlayEntryIntent;
  readonly onLoadingProgress?: RuntimeLoadingProgressListener;
}

export type PlayEntrySessionPort = Pick<
  GameSession,
  "saveManagement" | "createSlot" | "openLatestSlot"
>;

/** Apply a one-time homepage session command without touching unavailable storage. */
export async function applyPlayEntryIntent(
  session: PlayEntrySessionPort,
  intent: PlayEntryIntent | null | undefined
): Promise<boolean> {
  if (!intent || !session.saveManagement.available) {
    return false;
  }
  if (intent.kind === "new") {
    await session.createSlot(NEW_PLAY_SLOT_NAME);
  } else {
    await session.openLatestSlot();
  }
  return true;
}

export class GameRuntime implements WorldInputActions {
  private readonly renderer: WorldRenderSurface;
  private readonly listener: Listener;
  private readonly session: GameSession;
  private readonly buildController: BuildController;
  private readonly inputController: WorldInputController;
  private readonly progression: ProgressionPresenter;
  private readonly tutorial: TutorialCoordinator;
  private readonly preferences: PlayerPreferencesController;
  private readonly catalog: ContentCatalog;
  private readonly system: RuntimeSystemController;
  private readonly loop: RuntimeLoop;
  private stopAudioGestureGate: (() => void) | null = null;
  private pendingPlayEntryIntent: PlayEntryIntent | null;
  private readonly preparedLoadStatus: SessionLoadStatus;
  private playEntryIntentAppliedValue = false;
  private entered = false;
  private destroyed = false;
  private enterPromise: Promise<boolean> | null = null;
  private readonly inspection = new InspectionController();
  readonly saves: RuntimeSaveActions;
  private hovered: GridPosition | null = null;
  private demolishAreaPreview: DemolishAreaPreview | null = null;
  private keyboardCursor: GridPosition | null = null;
  private message: RuntimeNotice = notice("notice.start.place-extractor");
  private presentationTimeSeconds: number;
  private civilizationEvents: readonly CivilizationEventEnvelope[] = [];
  private civilizationLastCommandFailure: string | null = null;
  private minimapProjectionCache: {
    readonly key: string;
    readonly resources: readonly RuntimeMinimapResource[];
    readonly structures: readonly RuntimeMinimapStructure[];
    readonly revealedAreas: readonly GridBounds[];
    readonly outpost: GridPosition | null;
  } | null = null;
  private worldOverviewCache: {
    readonly boundsKey: string;
    readonly tick: number;
    readonly world: ReturnType<GameSession["simulation"]["worldSnapshot"]>;
  } | null = null;
  private assetModuleOpen = false;
  private assetModuleProjection: RuntimeAssetModuleProjection =
    CLOSED_ASSET_MODULE_PROJECTION;
  private assetProjectionCaches: AssetProjectionCaches = {
    structure: null,
    dynamic: null
  };
  private assetProjectionPendingKey: string | null = null;
  private sessionRevision = 1;
  private readonly achievementCompletionQueue =
    new AchievementCompletionQueue();

  private constructor(
    session: GameSession,
    renderer: WorldRenderSurface,
    listener: Listener,
    preferences: PlayerPreferencesController,
    catalog: ContentCatalog,
    playEntryIntent: PlayEntryIntent | null,
    loadStatus: SessionLoadStatus
  ) {
    this.session = session;
    this.renderer = renderer;
    this.listener = listener;
    this.preferences = preferences;
    this.catalog = catalog;
    this.pendingPlayEntryIntent = playEntryIntent;
    this.preparedLoadStatus = loadStatus;
    this.presentationTimeSeconds = simulationPresentationTime(
      session.simulation
    );
    this.system = new RuntimeSystemController(renderer);
    this.saves = new RuntimeSaveActions(
      session,
      (outcome, renderNow) =>
        this.applySaveOutcome(outcome, renderNow)
    );
    this.buildController = new BuildController(
      () => this.session.simulation,
      catalog
    );
    this.progression = new ProgressionPresenter(
      this.session.simulation.summarySnapshot()
    );
    this.tutorial = new TutorialCoordinator(
      this.session.simulation.summarySnapshot(),
      performance.now()
    );
    this.inputController = new WorldInputController(renderer, this);
    this.loop = new RuntimeLoop({
      advance: (time) => this.advance(time),
      render: () => this.render(),
      emit: () => this.emit(false),
      save: () => this.save()
    });
  }

  static async create(
    host: HTMLElement,
    listener: Listener,
    dependencies: GameRuntimeCreateDependencies = {}
  ): Promise<GameRuntime> {
    const reportLoading = (
      stageId: Parameters<typeof runtimeLoadingProgress>[0],
      progressPermille: number
    ) => dependencies.onLoadingProgress?.(
      runtimeLoadingProgress(stageId, progressPermille)
    );
    reportLoading("bootstrap", 20);
    const catalog =
      dependencies.catalog ?? CONTENT_CATALOG;
    reportLoading("preferences", 60);
    const preferences =
      dependencies.createPreferences?.() ??
      await createRuntimePreferences();
    reportLoading("save", 150);
    const loadSession =
      dependencies.loadSession ??
      (() =>
        GameSession.loadFromBrowser(
          dependencies.profile ?? LEGACY_V7_SIMULATION_PROFILE
        ));
    let session: GameSession | null = null;
    let renderer: WorldRenderSurface | null = null;
    try {
      const loaded = await loadSession();
      session = loaded.session;
      reportLoading("visuals", 240);
      renderer = await (
        dependencies.createRenderer ?? createWorldRenderer
      )(
        host,
        catalog,
        "continuous-v1",
        (progress) => reportLoading(
          "visuals",
          240 + progress.completedWeight * 6.2
        )
      );
      reportLoading("world", 880);
      const runtime = new GameRuntime(
        session,
        renderer,
        listener,
        preferences,
        catalog,
        dependencies.playEntryIntent ?? null,
        loaded.loadStatus
      );
      reportLoading("world", 940);
      runtime.renderer.setAccessibilityLabel(
        preferences.canvasLabel()
      );
      runtime.renderer.setKeyboardShortcuts(
        preferences.keybindings
      );
      reportLoading("ready", 1000);
      return runtime;
    } catch (error) {
      renderer?.destroy();
      if (session) await session.close();
      preferences.destroy();
      throw error;
    }
  }

  get playEntryIntentApplied(): boolean {
    return this.playEntryIntentAppliedValue;
  }

  get worldEntered(): boolean {
    return this.entered;
  }

  get preparedLocale(): Locale {
    return this.preferences.locale;
  }

  /**
   * Commit the prepared runtime exactly once. Until this method succeeds the
   * runtime owns no input listeners, RAF loop, autosave lifecycle, or world
   * tick advancement. This is the only boundary allowed to consume a public
   * play-entry intent.
   */
  enterWorld(): Promise<boolean> {
    if (this.destroyed) {
      return Promise.reject(new Error("runtime has been destroyed"));
    }
    if (this.entered) return Promise.resolve(true);
    if (this.enterPromise) return this.enterPromise;
    this.enterPromise = this.commitWorldEntry().finally(() => {
      this.enterPromise = null;
    });
    return this.enterPromise;
  }

  private async commitWorldEntry(): Promise<boolean> {
    const intent = this.pendingPlayEntryIntent;
    if (intent) {
      // GameSession delegates to the serialized, createSlotValidated-backed
      // service. The URL command is retained until this operation succeeds.
      this.playEntryIntentAppliedValue = await applyPlayEntryIntent(
        this.session,
        intent
      );
      if (this.playEntryIntentAppliedValue) {
        this.pendingPlayEntryIntent = null;
        this.resetAfterSessionChange();
      }
    }

    if (this.playEntryIntentAppliedValue && intent?.kind === "new") {
      this.message = notice("notice.slot.created", {
        name: NEW_PLAY_SLOT_NAME
      });
    } else {
      const loadNotice = noticeForLoadStatus(this.preparedLoadStatus);
      if (loadNotice) this.message = loadNotice;
    }

    // Do not allow time spent reading the prologue to become the first frame's
    // catch-up delta.
    this.system.resetClockBaseline();
    this.stopAudioGestureGate ??= listenForFirstAudioGesture(
      window,
      () => this.preferences.unlockAudio()
    );
    this.inputController.attach();
    const visualQaCapture = isVisualQaCaptureMode();
    if (visualQaCapture) {
      this.message = this.system.togglePause();
      const focus = visualQaFocusPosition();
      if (focus) {
        this.buildController.selectTool(
          operationSelection("inspect")
        );
        this.message = this.inspection.inspect(
          this.session.simulation,
          focus
        );
      }
    }
    this.emit(true);
    void this.refreshSlotFacts();
    if (visualQaCapture) {
      markVisualQaReady(this.session.simulation.tick);
    } else {
      this.loop.start();
    }
    this.entered = true;
    return true;
  }

  getSelectedTool(): ToolSelection {
    return this.buildController.selectedTool;
  }

  getBuildingShortcut(index: number): ToolSelection | null {
    return buildingShortcut(index);
  }

  getCoreKeybindings(): CoreKeyBindings {
    return this.preferences.keybindings;
  }

  isContinuousPlacementSelection(): boolean {
    return this.buildController.isContinuousPlacementSelection();
  }

  setHovered(position: GridPosition | null): void {
    const keyboardCursorWasVisible = this.keyboardCursor !== null;
    this.keyboardCursor = null;
    if (
      !keyboardCursorWasVisible &&
      samePosition(this.hovered, position)
    ) {
      return;
    }
    this.hovered = position;
    this.emit(true);
  }

  moveKeyboardCursor(delta: GridPosition): void {
    const origin = this.ensureKeyboardCursor();
    if (!origin) return;
    const next = {
      x: origin.x + delta.x,
      y: origin.y + delta.y
    };
    if (
      !Number.isSafeInteger(next.x) ||
      !Number.isSafeInteger(next.y)
    ) {
      return;
    }
    this.keyboardCursor = next;
    this.hovered = next;
    this.emit(true);
  }

  useKeyboardTool(): void {
    const position = this.ensureKeyboardCursor();
    if (position) this.useTool(position);
  }

  selectTool(tool: ToolSelection): void {
    this.preferences.unlockAudio();
    this.demolishAreaPreview = null;
    this.message = this.buildController.selectTool(tool);
    if (!isOperationSelection(tool, "inspect")) {
      this.inspection.clear();
    }
    if (isOperationSelection(tool, "pan")) {
      this.keyboardCursor = null;
      this.hovered = null;
    } else {
      this.ensureKeyboardCursor();
    }
    this.emit(true);
  }

  rotateSelection(): void {
    this.message = this.buildController.rotateSelection(this.hovered);
    this.inspection.handleWorldChanged(
      this.session.simulation
    );
    void this.save();
    this.emit(true);
  }

  recordTutorialAction(action: TutorialAction): boolean {
    return this.session.simulation.recordTutorialAction(action);
  }

  togglePause(): void {
    const wasPaused = this.system.paused;
    this.message = this.system.togglePause();
    if (!wasPaused && this.system.paused) {
      this.loop.requestLifecycleSave();
    }
    this.emit(true);
  }

  suppressAchievementCompletions(): void {
    this.achievementCompletionQueue.discardAll();
    this.emit(false);
  }

  presentAchievementCompletion(groupId: string): void {
    this.achievementCompletionQueue.markPresented(
      groupId,
      performance.now()
    );
  }

  cycleSpeed(): void {
    this.message = this.system.cycleSpeed();
    this.emit(true);
  }

  resetCamera(): void {
    this.message = this.system.resetCamera();
    this.emit(true);
  }

  zoomBy(factor: number): void {
    this.message = this.system.zoomBy(factor);
    this.emit(true);
  }

  resetGame(): void {
    if (!this.session.reset()) {
      this.message = notice("notice.reset.protected");
      this.emit(true);
      return;
    }
    this.system.resetSessionState();
    this.presentationTimeSeconds = simulationPresentationTime(
      this.session.simulation
    );
    this.buildController.reset();
    this.progression.reset(
      this.session.simulation.summarySnapshot()
    );
    this.tutorial.reset(
      this.session.simulation.summarySnapshot(),
      performance.now()
    );
    this.inspection.clear();
    this.hovered = null;
    this.demolishAreaPreview = null;
    this.keyboardCursor = null;
    this.civilizationEvents = [];
    this.civilizationLastCommandFailure = null;
    this.achievementCompletionQueue.clear();
    this.message = notice("notice.reset.complete");
    void this.save();
    this.emit(true);
  }

  useTool(
    position: GridPosition,
    resourceNodeHit: GridPosition | null = null
  ): void {
    this.preferences.unlockAudio();
    if (
      isOperationSelection(
        this.buildController.selectedTool,
        "inspect"
      )
    ) {
      this.inspect(position, resourceNodeHit);
      return;
    }
    this.applyBuildAction(this.buildController.useTool(position));
  }

  setDemolishAreaSelection(
    start: GridPosition,
    end: GridPosition
  ): void {
    this.keyboardCursor = null;
    this.hovered = { ...end };
    this.demolishAreaPreview =
      this.buildController.previewDemolishArea(start, end);
    this.emit(true);
  }

  useDemolishArea(
    start: GridPosition,
    end: GridPosition
  ): void {
    this.preferences.unlockAudio();
    this.hovered = { ...end };
    this.demolishAreaPreview = null;
    this.applyBuildAction(
      this.buildController.demolishArea(start, end)
    );
  }

  clearDemolishAreaSelection(): void {
    if (!this.demolishAreaPreview) return;
    this.demolishAreaPreview = null;
    this.emit(true);
  }

  extendContinuousPlacement(
    start: GridPosition,
    target: GridPosition
  ): GridPosition {
    const result = this.buildController.extendContinuousPlacement(
      start,
      target
    );
    this.applyBuildAction(result);
    return result.lastCell;
  }

  isContinuousPlacementBuilding(position: GridPosition): boolean {
    return this.buildController.isContinuousPlacementBuilding(position);
  }

  handleVisibilityChange(): void {
    this.system.handleVisibilityChange();
    this.preferences.handleVisibilityChange(
      typeof document !== "undefined" && document.hidden
    );
  }

  render(): void {
    const snapshot = this.session.simulation.worldSnapshot(
      this.renderer.snapshotQueryBounds()
    );
    const civilization = this.currentCivilizationView();
    const solarCalendar = projectSolarCalendar(
      this.sessionRevision,
      snapshot.tick,
      SOLAR_CALENDAR_V1
    );
    const lighting = projectLightingPresentation({
      simulationTick: snapshot.tick,
      calendar: solarCalendar,
      civilization: civilization.snapshot,
      buildings: snapshot.buildings,
      catalog: this.catalog,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    const frame: RenderFrame = {
      snapshot,
      presentationTimeSeconds: this.presentationTimeSeconds,
      simulationPaused: this.system.paused,
      solarCalendar,
      lighting,
      hovered: this.hovered,
      selectedTool: this.buildController.selectedTool,
      selectedDirection: this.buildController.selectedDirection,
      preview: this.currentBuildPreview(),
      demolishAreaPreview: this.demolishAreaPreview,
      selectedPosition: this.inspection.selectedPosition,
      inspectionFocusPosition:
        this.inspection.focusedPosition,
      tutorialStepId: snapshot.tutorialStepId,
      civilizationSnapshot: civilization.snapshot,
      // Presentation consumes the exact authoritative era. Asset selection
      // and missing-publication diagnostics remain renderer responsibilities.
      headquartersEraId: civilization.snapshot?.activeEraId ?? null
    };
    this.renderer.render(frame);
  }

  save(): Promise<void> {
    return this.session.save().then((status) => {
      if (status === "storage-unavailable") {
        this.message = notice("notice.storage.unavailable");
        this.emit(false);
      } else if (status === "failed") {
        this.message = notice("notice.save.failed");
        this.emit(false);
      }
    });
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopAudioGestureGate?.();
    this.stopAudioGestureGate = null;
    this.loop.stop();
    void this.session.close();
    this.inputController.detach();
    this.preferences.destroy();
    this.renderer.destroy();
  }

  closeInspector(): void {
    this.inspection.clear();
    this.emit(true);
  }

  focusInspectionCell(position: GridPosition | null): void {
    this.inspection.focus(
      position,
      this.currentLocalFlowDiagnostic()
    );
    this.emit(true);
  }

  navigateMinimap(position: GridPosition): void {
    const bounds = this.currentCivilizationView().snapshot?.worldBounds;
    if (
      !bounds ||
      !Number.isSafeInteger(position.x) ||
      !Number.isSafeInteger(position.y) ||
      position.x < bounds.minX ||
      position.x > bounds.maxX ||
      position.y < bounds.minY ||
      position.y > bounds.maxY
    ) {
      return;
    }
    this.renderer.setCameraView(position);
    this.emit(true);
  }

  setAssetModuleOpen(open: boolean): void {
    if (this.assetModuleOpen === open) return;
    this.assetModuleOpen = open;
    if (!open) {
      this.assetModuleProjection = CLOSED_ASSET_MODULE_PROJECTION;
      this.assetProjectionPendingKey = null;
    }
    this.emit(false);
  }

  locateAssetTarget(queryKey: string, targetKey: string): boolean {
    if (this.assetModuleProjection.status !== "available" ||
      this.assetModuleProjection.queryKey !== queryKey) return false;
    const target = this.assetModuleProjection.targets[targetKey];
    if (!target || target.queryKey !== queryKey || target.targetKey !== targetKey) {
      return false;
    }
    const bounds = this.currentCivilizationView().snapshot?.worldBounds;
    if (!bounds || !Number.isSafeInteger(target.position.x) ||
      !Number.isSafeInteger(target.position.y) || target.position.x < bounds.minX ||
      target.position.x > bounds.maxX || target.position.y < bounds.minY ||
      target.position.y > bounds.maxY) return false;
    if (target.kind === "building" &&
      this.session.simulation.buildingSnapshot(target.position) === null) return false;
    const civilization = this.currentCivilizationView().snapshot;
    if (target.kind === "headquarters" && (!civilization ||
      !samePosition(civilization.headquarters.position, target.position))) return false;
    if (target.kind === "outpost" && (!civilization ||
      !samePosition(civilization.settlement.position, target.position))) return false;
    this.assetModuleOpen = false;
    this.assetModuleProjection = CLOSED_ASSET_MODULE_PROJECTION;
    this.renderer.setCameraView(target.position);
    this.buildController.selectTool(operationSelection("inspect"));
    this.message = this.inspection.inspect(this.session.simulation, target.position);
    this.emit(true);
    return true;
  }

  toggleAudioMuted(): void {
    this.message = this.preferences.toggleAudioMuted();
    this.emit(true);
  }

  setAudioVolume(volume: number): void {
    this.preferences.setAudioVolume(volume);
    this.emit(false);
  }

  toggleSfxMuted(): void {
    this.message = this.preferences.toggleSfxMuted();
    this.emit(true);
  }

  setSfxVolume(volume: number): void {
    this.preferences.setSfxVolume(volume);
    this.emit(false);
  }

  toggleMusicMuted(): void {
    this.message = this.preferences.toggleMusicMuted();
    this.emit(true);
  }

  setMusicVolume(volume: number): void {
    this.preferences.setMusicVolume(volume);
    this.emit(false);
  }

  setRenderProfile(profile: RenderProfile): void {
    this.preferences.setRenderProfile(profile);
    this.emit(true);
  }

  setCoreKeybinding(action: CoreKeyAction, code: string): boolean {
    const accepted = this.preferences.setCoreKeybinding(action, code);
    if (accepted) {
      this.renderer.setKeyboardShortcuts(
        this.preferences.keybindings
      );
      this.emit(true);
    }
    return accepted;
  }

  resetCoreKeybindings(): void {
    this.preferences.resetCoreKeybindings();
    this.renderer.setKeyboardShortcuts(
      this.preferences.keybindings
    );
    this.emit(true);
  }

  setLocale(locale: Locale): void {
    const localeNotice = this.preferences.setLocale(locale);
    if (!localeNotice) return;
    this.renderer.setAccessibilityLabel(
      this.preferences.canvasLabel()
    );
    this.message = localeNotice;
    this.emit(true);
  }

  setSystemPanelOpen(open: boolean): void {
    this.system.setPanelOpen(open);
    if (open) this.loop.requestLifecycleSave();
    this.emit(true);
  }

  selectTechnology(technologyId: TechnologyId): TechnologyCommandResult | null {
    const result = this.session.simulation.executeTechnologyCommand({
      type: "technology.select",
      technologyId
    });
    if (result?.ok === true) void this.save();
    this.emit(true);
    return result;
  }

  pauseTechnology(technologyId: TechnologyId): TechnologyCommandResult | null {
    const result = this.session.simulation.executeTechnologyCommand({
      type: "technology.pause",
      technologyId
    });
    if (result?.ok === true) void this.save();
    this.emit(true);
    return result;
  }

  selectBuildingRecipe(
    position: GridPosition,
    recipeId: string
  ): BuildingRecipeSelectionResult {
    const result = this.session.simulation.selectBuildingRecipe(
      position,
      recipeId
    );
    this.message = result.ok
      ? notice("notice.recipe.selected")
      : notice(
          result.reason === "processor-busy"
            ? "notice.recipe.error.busy"
            : result.reason === "recipe-locked"
              ? "notice.recipe.error.locked"
              : "notice.recipe.error.unavailable"
        );
    if (result.ok) void this.save();
    this.emit(true);
    return result;
  }

  authorizeHeadquartersConstruction(): RuntimeCivilizationCommandOutcome {
    const snapshot = this.session.simulation.civilizationSnapshot();
    const projectId =
      snapshot?.headquarters.project?.projectId ??
      MVP_CIVILIZATION_DEFINITION.headquarters.project.projectId;
    return this.authorizeConstruction(projectId, "headquarters");
  }

  authorizeOutpostConstruction(): RuntimeCivilizationCommandOutcome {
    const snapshot = this.session.simulation.civilizationSnapshot();
    const projectId =
      snapshot?.settlement.project?.projectId ??
      MVP_CIVILIZATION_DEFINITION.settlement.project.projectId;
    return this.authorizeConstruction(projectId, "outpost");
  }

  authorizeFrontierTransition(): RuntimeCivilizationCommandOutcome {
    return this.authorizeEraTransition(
      MVP_CIVILIZATION_DEFINITION.transition.fromEraId,
      MVP_CIVILIZATION_DEFINITION.transition.toEraId
    );
  }

  authorizeEraTransition(
    fromEraId: `era.${string}`,
    toEraId: `era.${string}`
  ): RuntimeCivilizationCommandOutcome {
    const result = this.session.simulation.authorizeEraTransition(
      fromEraId,
      toEraId
    );
    const snapshot = this.session.simulation.civilizationSnapshot();
    const events = this.consumeCivilizationEvents();
    const committed =
      result?.ok === true &&
      snapshot !== null &&
      snapshot.activeEraId === toEraId;
    this.civilizationLastCommandFailure =
      result?.ok === false
        ? result.reason
        : result === null || !committed
          ? "civilization-unavailable"
          : null;
    if (committed) void this.save();
    // Keep the command boundary free of synchronous Pixi work. The caller
    // must be allowed to close the technology tree and mount the transition
    // screen before the next RAF presents the new-era headquarters skin.
    // Rendering immediately here used to let one presentation error abort the
    // click handler and leave the whole shell looking frozen.
    this.emit(false);
    return {
      result,
      snapshot,
      events,
      committed
    };
  }

  private authorizeConstruction(
    projectId: ConstructionProjectId,
    kind: "headquarters" | "outpost"
  ): RuntimeCivilizationCommandOutcome {
    const result =
      this.session.simulation.authorizeCivilizationConstruction(
        projectId
      );
    const snapshot = this.session.simulation.civilizationSnapshot();
    const events = this.consumeCivilizationEvents();
    const project =
      kind === "headquarters"
        ? snapshot?.headquarters.project
        : snapshot?.settlement.project;
    const committed =
      result?.ok === true &&
      project?.projectId === projectId;
    this.civilizationLastCommandFailure =
      result?.ok === false
        ? result.reason
        : result === null || !committed
          ? "civilization-unavailable"
          : null;
    if (committed) void this.save();
    this.emit(true);
    return {
      result,
      snapshot,
      events,
      committed
    };
  }

  private advance(time: number): void {
    const simulationSeconds = this.system.advanceFrame(time);
    if (simulationSeconds > 0) {
      this.session.simulation.advance(simulationSeconds);
      this.presentationTimeSeconds = simulationPresentationTime(
        this.session.simulation
      );
    }
    const events = this.session.simulation.drainEvents();
    this.consumeCivilizationEvents();
    // Web projects current state from authoritative snapshots. These two
    // transition journals have no Web consumer, so retaining them makes busy
    // factories grow memory without bound as headquarters receipts arrive.
    this.session.simulation.drainHeadquartersStockpileEvents();
    this.session.simulation.drainTechnologyEvents();
    this.preferences.handleEvents(events);

    if (
      events.some(
        ({ event }) => event.type === "objective.completed"
      )
    ) {
      const contractMessage =
        this.progression.consumeStartedMessage(
          this.session.simulation.summarySnapshot()
        );
      if (contractMessage) this.message = contractMessage;
    }
  }

  private emit(renderNow: boolean): void {
    const snapshot = this.session.simulation.snapshot();
    const achievements =
      this.session.simulation.achievementSnapshot();
    const headquartersStockpile = readHeadquartersStockpileView(
      this.session.simulation,
      snapshot.tick
    );
    const achievementCompletions =
      this.achievementCompletionQueue.enqueue(
        this.session.simulation.drainAchievementEvents(),
        achievements,
        performance.now()
      );
    const civilization = this.currentCivilizationView();
    const solarCalendar = projectSolarCalendar(
      this.sessionRevision,
      snapshot.tick,
      SOLAR_CALENDAR_V1
    );
    const lighting = projectLightingPresentation({
      simulationTick: snapshot.tick,
      calendar: solarCalendar,
      civilization: civilization.snapshot,
      buildings: snapshot.buildings,
      catalog: this.catalog,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    });
    const worldBounds = civilization.snapshot?.worldBounds ??
      civilization.scenario?.playableBounds ?? null;
    const overview = worldBounds ? this.currentWorldOverview(worldBounds, snapshot.tick) : null;
    const selectedPosition = this.inspection.selectedPosition;
    const selectedBuilding = selectedPosition
      ? this.session.simulation.buildingSnapshot(selectedPosition)
      : null;
    const selectedResourceNode = selectedPosition && !selectedBuilding
      ? this.session.simulation.getResourceNode(selectedPosition)
      : null;
    const splitterFlowDiagnostic =
      projectSplitterFlowDiagnostic(selectedBuilding);
    const localFlowDiagnostic = splitterFlowDiagnostic
      ? null
      : this.currentLocalFlowDiagnostic();
    this.listener({
      snapshot,
      selectedBuilding,
      selectedResourceNode,
      selectedTool: this.buildController.selectedTool,
      selectedDirection: this.buildController.selectedDirection,
      placementPreview: this.currentPlacementPreview(
        headquartersStockpile
      ),
      paused: this.system.paused,
      speed: this.system.speed,
      message: this.preferences.localize(
        this.progression.resolveMessage(snapshot, this.message),
      ),
      selectedPosition,
      keyboardCursorPosition: this.keyboardCursor,
      worldCellSize: CELL_SIZE,
      localFlowDiagnostic,
      splitterFlowDiagnostic,
      inspectionFocusPosition:
        this.inspection.focusedPosition,
      tutorialHintLevel: this.tutorial.hintLevel(
        snapshot,
        performance.now()
      ),
      audioMuted: this.preferences.audioMuted,
      audioVolume: this.preferences.audioVolume,
      sfxMuted: this.preferences.sfxMuted,
      sfxVolume: this.preferences.sfxVolume,
      musicMuted: this.preferences.musicMuted,
      musicVolume: this.preferences.musicVolume,
      musicAvailable: this.preferences.musicAvailable,
      renderProfile: this.preferences.renderProfile,
      coreKeybindings: this.preferences.keybindings,
      locale: this.preferences.locale,
      saveManagement: this.saves.state,
      civilization,
      technologyResearch: this.session.simulation.technologyResearchSnapshot(),
      achievements,
      achievementCompletions,
      headquartersStockpile,
      solarCalendar,
      lighting,
      minimap: this.currentMinimapView(civilization, overview, snapshot.buildings),
      assetModule: this.assetModuleProjection
    });
    if (this.assetModuleOpen && overview && worldBounds) {
      this.refreshAssetModuleProjection(
        snapshot,
        civilization,
        overview,
        worldBounds,
        headquartersStockpile
      );
    }
    if (renderNow) this.render();
  }

  private applyBuildAction(result: BuildActionResult): void {
    if (result.message) this.message = result.message;
    if (result.changed) {
      this.changed();
    } else if (result.message) {
      this.preferences.playInvalidPlacement();
      this.emit(true);
    }
  }

  private changed(): void {
    this.inspection.handleWorldChanged(
      this.session.simulation
    );
    void this.save();
    this.emit(true);
  }

  private inspect(
    position: GridPosition,
    resourceNodeHit: GridPosition | null = null
  ): void {
    this.message = this.inspection.inspect(
      this.session.simulation,
      position,
      resourceNodeHit
    );
    this.emit(true);
  }

  private currentBuildPreview(): BuildPreview | null {
    return this.hovered
      ? this.buildController.previewAt(this.hovered)
      : null;
  }

  private currentPlacementPreview(
    headquartersStockpile: RuntimeView["headquartersStockpile"]
  ):
    | RuntimeView["placementPreview"]
    | null {
    const preview = this.currentBuildPreview();
    if (!preview) return null;
    const definition = preview.buildingId
      ? this.catalog.buildings.find((candidate) =>
          candidate.id === preview.buildingId)
      : null;
    const funding = preview.mode === "place" && definition
      ? projectBuildFunding(
          definition,
          this.session.simulation.isContentUnlocked(definition.id),
          this.catalog,
          headquartersStockpile
        )
      : null;
    return {
      ...preview,
      funding,
      message: this.preferences.localize(
        buildPreviewNotice(
          preview,
          this.buildController.selectedDirection
        )
      )
    };
  }

  private currentLocalFlowDiagnostic():
    RuntimeView["localFlowDiagnostic"] {
    return projectLocalFlowDiagnostic(
      this.session.simulation,
      this.inspection.selectedPosition
    );
  }

  private resetAfterSessionChange(): void {
    const snapshot = this.session.simulation.summarySnapshot();
    this.system.resetSessionState();
    this.presentationTimeSeconds = simulationPresentationTime(
      this.session.simulation
    );
    this.buildController.reset();
    this.progression.reset(snapshot);
    this.tutorial.reset(snapshot, performance.now());
    this.inspection.clear();
    this.hovered = null;
    this.keyboardCursor = null;
    this.civilizationEvents = [];
    this.civilizationLastCommandFailure = null;
    this.achievementCompletionQueue.clear();
    this.sessionRevision += 1;
    this.assetProjectionCaches = { structure: null, dynamic: null };
    this.minimapProjectionCache = null;
    this.worldOverviewCache = null;
    this.assetModuleProjection = CLOSED_ASSET_MODULE_PROJECTION;
  }

  private consumeCivilizationEvents(): readonly CivilizationEventEnvelope[] {
    const events = this.session.simulation.drainCivilizationEvents();
    this.civilizationEvents = events;
    this.preferences.handleCivilizationEvents(events);
    return events;
  }

  private currentCivilizationView(): RuntimeCivilizationView {
    const snapshot = this.session.simulation.civilizationSnapshot();
    const requirements =
      this.session.simulation.civilizationRequirements();
    const advancedTransition =
      this.session.simulation.advancedEraTransitionSnapshot();
    const bridgeDiagnostics =
      this.session.simulation.civilizationBridgeDiagnostics();
    if (!snapshot || !requirements) {
      return {
        status: "unavailable",
        unavailableReason: "civilization-unavailable",
        scenario: null,
        snapshot: null,
        requirements: null,
        advancedTransition: null,
        events: this.civilizationEvents,
        bridgeDiagnostics,
        firstFailure: this.civilizationLastCommandFailure
          ? {
              reasonCode: this.civilizationLastCommandFailure,
              recoveryAction: recoveryActionForReason(
                this.civilizationLastCommandFailure
              )
            }
          : null,
        lastCommandFailure: this.civilizationLastCommandFailure
      };
    }
    const firstFailure = firstCivilizationFailure(
      snapshot,
      bridgeDiagnostics,
      this.civilizationLastCommandFailure
    );
    return {
      status: "available",
      unavailableReason: null,
      scenario: {
        scenarioId: MVP_SCENARIO.id,
        scenarioVersion: MVP_SCENARIO.version,
        seed: snapshot.seed,
        playableBounds: snapshot.worldBounds
      },
      snapshot,
      requirements,
      advancedTransition,
      events: this.civilizationEvents,
      bridgeDiagnostics,
      firstFailure,
      lastCommandFailure: this.civilizationLastCommandFailure
    };
  }

  private currentMinimapView(
    civilization: RuntimeCivilizationView,
    world: ReturnType<GameSession["simulation"]["worldSnapshot"]> | null,
    buildings: ReturnType<GameSession["simulation"]["snapshot"]>["buildings"]
  ): RuntimeMinimapView {
    const civicSnapshot = civilization.snapshot;
    const worldBounds =
      civicSnapshot?.worldBounds ?? civilization.scenario?.playableBounds;
    if (!civicSnapshot || !worldBounds) {
      return {
        status: "unavailable",
        activeEraId: civicSnapshot?.activeEraId ?? null
      };
    }
    const projectionKey = [
      civicSnapshot.seed,
      world?.topologyVersion ?? "none",
      worldBounds.minX,
      worldBounds.maxX,
      worldBounds.minY,
      worldBounds.maxY,
      world?.exploration.revision ?? "no-exploration",
      ...(world?.resourceNodes ?? []).flatMap(({ position, resourceNodeId }) => [
        resourceNodeId,
        position.x,
        position.y
      ]),
      civicSnapshot.settlement.position.x,
      civicSnapshot.settlement.position.y,
      Number(civicSnapshot.settlement.established)
    ].join(":");
    if (this.minimapProjectionCache?.key !== projectionKey) {
      const exploration = world?.exploration ?? null;
      const revealedAreas = (exploration?.revealAreas ?? []).map(
        ({ bounds }) => ({ ...bounds })
      );
      this.minimapProjectionCache = {
        key: projectionKey,
        resources: (world?.resourceNodes ?? []).map(
          ({ position, resourceNodeId }) => ({
            position: { ...position },
            resourceNodeId
          })
        ),
        structures: buildings.filter(({ position }) =>
          explorationPositionRevealed(position, exploration)
        ).map(({ position, buildingId, kind, direction }) => ({
          position: { ...position },
          buildingId,
          kind: kind === "belt"
            ? "transport" as const
            : "building" as const,
          direction
        })),
        revealedAreas,
        outpost: explorationPositionRevealed(
          civicSnapshot.settlement.position,
          exploration
        )
          ? { ...civicSnapshot.settlement.position }
          : null
      };
    }
    const projection = this.minimapProjectionCache;
    return {
      status: "available",
      activeEraId: civicSnapshot.activeEraId,
      worldBounds: { ...worldBounds },
      viewportBounds: { ...this.renderer.visibleWorldBounds() },
      resources: projection.resources,
      structures: projection.structures,
      revealedAreas: projection.revealedAreas,
      headquarters: { ...civicSnapshot.headquarters.position },
      outpost: projection.outpost
    };
  }

  private currentWorldOverview(
    bounds: NonNullable<RuntimeCivilizationView["scenario"]>["playableBounds"],
    tick: number
  ): ReturnType<GameSession["simulation"]["worldSnapshot"]> {
    const boundsKey = [bounds.minX, bounds.maxX, bounds.minY, bounds.maxY].join(":");
    if (this.worldOverviewCache?.boundsKey === boundsKey &&
      tick >= this.worldOverviewCache.tick && tick - this.worldOverviewCache.tick < 5) {
      return this.worldOverviewCache.world;
    }
    const world = this.session.simulation.worldSnapshot(bounds);
    this.worldOverviewCache = { boundsKey, tick, world };
    return world;
  }

  private refreshAssetModuleProjection(
    snapshot: ReturnType<GameSession["simulation"]["snapshot"]>,
    civilization: RuntimeCivilizationView,
    world: ReturnType<GameSession["simulation"]["worldSnapshot"]>,
    worldBounds: NonNullable<RuntimeCivilizationView["scenario"]>["playableBounds"],
    headquartersStockpile: RuntimeView["headquartersStockpile"]
  ): void {
    const key = [this.sessionRevision, snapshot.tick, world.topologyVersion].join(":");
    if (this.assetProjectionPendingKey === key ||
      (this.assetModuleProjection.status !== "closed" &&
        this.assetModuleProjection.revision === snapshot.tick &&
        this.assetModuleProjection.topologyVersion === world.topologyVersion)) return;
    const preferences = readAssetModulePreferences(
      typeof localStorage === "undefined" ? null : localStorage
    );
    const input: AssetProjectionInput = {
      queryKey: `${this.catalog.contentVersion}:${this.sessionRevision}:${
        snapshot.tick}:${world.topologyVersion}`,
      revision: snapshot.tick,
      // The five-tick overview cache reuses only bounds/topology facts. Dynamic
      // material facts still come from this same authoritative snapshot tick.
      worldRevision: snapshot.tick,
      civilizationRevision: civilization.snapshot?.tick ?? null,
      sessionRevision: this.sessionRevision,
      seed: snapshot.seed,
      receiverCompositionFingerprint:
        `${MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition.contentVersion}:${
          MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition.rulesetVersion}:${
          MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.definition.scenarioVersion}`,
      topologyVersion: world.topologyVersion,
      content: this.catalog,
      snapshot,
      worldBounds,
      activeEraId: civilization.snapshot?.activeEraId ?? null,
      simulationPaused: this.system.paused,
      headquarters: civilization.snapshot?.headquarters.position ?? null,
      outpost: civilization.snapshot?.settlement.position ?? null,
      authoritativeEdges: this.assetEdges(snapshot.buildings, civilization),
      pinnedItemIds: new Set(preferences.pinnedItemIds),
      pinnedLineKeys: new Set(preferences.pinnedLineKeys),
      headquartersStockpile
    };
    this.assetProjectionPendingKey = key;
    void projectAssetModule(true, input, this.assetProjectionCaches)
      .then(({ projection, caches }) => {
        if (!this.assetModuleOpen || this.assetProjectionPendingKey !== key) return;
        this.assetModuleProjection = projection;
        this.assetProjectionCaches = caches;
        this.assetProjectionPendingKey = null;
        this.emit(false);
      })
      .catch(() => {
        if (this.assetProjectionPendingKey !== key) return;
        this.assetProjectionPendingKey = null;
      });
  }

  private assetEdges(
    buildings: ReturnType<GameSession["simulation"]["snapshot"]>["buildings"],
    civilization: RuntimeCivilizationView
  ): readonly AssetAuthoritativeEdge[] {
    const buildingByPosition = new Map<string, (typeof buildings)[number]>();
    const receivers = MVP_CIVILIZATION_LOGISTICS_BRIDGE_COMPOSITION.receivers;
    const headquartersDefinitionId = civilization.snapshot?.headquarters.buildingId;
    const headquartersDefinition = headquartersDefinitionId
      ? this.catalog.buildings.find((candidate) => candidate.id === headquartersDefinitionId)
      : null;
    const headquartersLayout = headquartersDefinition && civilization.snapshot
      ? resolveBuildingSpatialLayout(
          headquartersDefinition,
          civilization.snapshot.headquarters.position,
          0
        )
      : null;
    const headquartersReceiverPositions = new Set(
      headquartersLayout?.ok && headquartersDefinition?.ports.some((port) =>
        port.kind === "input" && port.side === "all")
        ? headquartersLayout.layout.footprint.map((position) =>
            `${position.x},${position.y}`)
        : []
    );
    const edges: AssetAuthoritativeEdge[] = [];
    for (const building of buildings) {
      const definition = this.catalog.buildings.find((candidate) =>
        candidate.id === building.buildingId);
      if (!definition) throw new Error(`Asset projection unknown building ${building.buildingId}`);
      const layout = resolveBuildingSpatialLayout(definition, building.position,
        building.direction);
      if (!layout.ok) throw new Error("Asset projection unsafe-coordinate");
      const placement = this.session.simulation.inspectPlacementPorts(
        building.buildingId, building.position, building.direction);
      if (!placement) throw new Error("Asset projection topology-inconsistent");
      const localFootprint = new Set<string>();
      for (const cell of layout.layout.footprint) {
        const key = `${cell.x},${cell.y}`;
        if (localFootprint.has(key) || buildingByPosition.has(key)) {
          throw new Error("Asset projection overlapping-footprint");
        }
        localFootprint.add(key);
        buildingByPosition.set(key, building);
      }
    }
    for (const building of buildings) {
      const definition = this.catalog.buildings.find((candidate) =>
        candidate.id === building.buildingId);
      if (!definition) throw new Error(`Asset projection unknown building ${building.buildingId}`);
      const layout = resolveBuildingSpatialLayout(definition, building.position,
        building.direction);
      if (!layout.ok) throw new Error("Asset projection unsafe-coordinate");
      const placement = this.session.simulation.inspectPlacementPorts(
        building.buildingId, building.position, building.direction);
      if (!placement) throw new Error("Asset projection topology-inconsistent");
      for (const port of layout.layout.portTargets.filter((candidate) =>
        candidate.kind === "output")) {
        const inspection = this.session.simulation.inspectOutputPort(
          building.position, port.portId);
        if (!inspection) throw new Error("Asset projection topology-inconsistent");
        const placementPort = placement.find((candidate) => candidate.portId === port.portId);
        if (!placementPort || !samePosition(placementPort.position, port.position) ||
          !samePosition(inspection.target.position, port.position)) {
          throw new Error("Asset projection topology-inconsistent");
        }
        const declaredReceiver = receivers.find((candidate) =>
          candidate.position.x === inspection.target.position.x &&
          candidate.position.y === inspection.target.position.y);
        const hubSurfaceReceiver = inspection.target.kind === "hub" &&
          headquartersReceiverPositions.has(
            `${inspection.target.position.x},${inspection.target.position.y}`)
          ? receivers.find((candidate) =>
              candidate.endpoint.receiverDefinitionId === headquartersDefinitionId)
          : undefined;
        const receiver = declaredReceiver ?? hubSurfaceReceiver;
        if (inspection.target.kind === "hub" && !receiver ||
          declaredReceiver && inspection.target.kind !== "hub") {
          throw new Error("Asset projection receiver-binding-mismatch");
        }
        const targetBuilding = buildingByPosition.get(
          `${inspection.target.position.x},${inspection.target.position.y}`);
        const targetKey = receiver
          ? receiver.endpoint.receiverDefinitionId === headquartersDefinitionId
            ? `headquarters:${receiver.position.x},${receiver.position.y}`
            : `outpost:${inspection.target.position.x},${inspection.target.position.y}`
          : targetBuilding ? buildingKey(targetBuilding)
            : `empty:${inspection.target.position.x},${inspection.target.position.y}`;
        edges.push({
          sourceKey: buildingKey(building),
          sourcePortId: port.portId,
          targetKey,
          targetPosition: inspection.target.position,
          status: inspection.status,
          itemId: inspection.itemId,
          reason: "reason" in inspection ? inspection.reason : null
        });
      }
    }
    return edges;
  }

  private ensureKeyboardCursor(): GridPosition | null {
    if (
      isOperationSelection(
        this.buildController.selectedTool,
        "pan"
      )
    ) {
      this.keyboardCursor = null;
      return null;
    }
    if (this.keyboardCursor) return this.keyboardCursor;
    const initial =
      this.hovered ??
      this.inspection.selectedPosition ??
      this.visibleWorldCenter();
    this.keyboardCursor = { ...initial };
    this.hovered = this.keyboardCursor;
    return this.keyboardCursor;
  }

  private visibleWorldCenter(): GridPosition {
    const bounds = this.renderer.visibleWorldBounds();
    return {
      x: Math.floor((bounds.minX + bounds.maxX) / 2),
      y: Math.floor((bounds.minY + bounds.maxY) / 2)
    };
  }

  private applySaveOutcome(
    outcome: SaveOperationOutcome,
    renderNow = true
  ): void {
    if (outcome.simulationChanged) this.resetAfterSessionChange();
    this.message = outcome.notice;
    this.emit(renderNow);
    void this.refreshSlotFacts();
  }

  private async refreshSlotFacts(): Promise<void> {
    try {
      await this.session.refreshSlotFacts();
      this.emit(false);
    } catch {
      // Facts are optional UI projections; failed reads remain unavailable.
    }
  }
}

export type { ToolSelection };

function positionInsideBounds(
  position: GridPosition,
  bounds: GridBounds
): boolean {
  return position.x >= bounds.minX && position.x <= bounds.maxX &&
    position.y >= bounds.minY && position.y <= bounds.maxY;
}

function explorationPositionRevealed(
  position: GridPosition,
  exploration: WorldExplorationSnapshot | null
): boolean {
  if (!exploration) return false;
  const grid = exploration.grid;
  if (!grid) {
    return exploration.revealAreas.some(({ bounds }) =>
      positionInsideBounds(position, bounds)
    );
  }
  if (!positionInsideBounds(position, grid.bounds)) return false;
  const index = (position.y - grid.bounds.minY) * grid.width +
    position.x - grid.bounds.minX;
  return grid.revealedCells[index] === 1;
}

function samePosition(
  first: GridPosition | null,
  second: GridPosition | null
): boolean {
  if (!first || !second) return first === second;
  return first.x === second.x && first.y === second.y;
}

function simulationPresentationTime(
  simulation: Pick<
    GameSession["simulation"],
    "tick" | "fractionalTick"
  >
): number {
  return (
    simulation.tick + simulation.fractionalTick
  ) / TICKS_PER_SECOND;
}

async function createRuntimePreferences(): Promise<PlayerPreferencesController> {
  const tracks = await loadGeneralBackgroundMusicManifest();
  return PlayerPreferencesController.create(
    (volume, muted, mix) =>
      new SynthAudio(volume, muted, undefined, undefined, undefined, {
        ...(mix ?? {}),
        musicTracks: tracks,
        ...(mix?.musicVolume === undefined ? {} : { musicVolume: mix.musicVolume }),
        ...(mix?.musicMuted === undefined ? {} : { musicMuted: mix.musicMuted })
      })
  );
}

function noticeForLoadStatus(
  status: SessionLoadStatus
): RuntimeNotice | null {
  if (status === "new") return null;
  if (status === "restored") return notice("notice.save.restored");
  if (status === "storage-unavailable") {
    return notice("notice.storage.unavailable");
  }
  if (status === "unsupported-newer") {
    return notice("notice.save.newer");
  }
  if (status === "unsupported-older") {
    return notice("notice.save.older");
  }
  return notice("notice.save.unreadable");
}

function firstCivilizationFailure(
  snapshot: CivilizationSnapshot,
  diagnostics: RuntimeCivilizationView["bridgeDiagnostics"],
  commandFailure: string | null
): RuntimeCivilizationFailure | null {
  if (commandFailure) {
    return {
      reasonCode: commandFailure,
      recoveryAction: recoveryActionForReason(commandFailure)
    };
  }

  const diagnostic = diagnostics.find(({ ok }) => !ok);
  if (diagnostic) {
    return {
      reasonCode: diagnostic.reason ?? "delivery-rejected",
      recoveryAction: "inspect-logistics"
    };
  }

  const supply = snapshot.supplyTargets.find(
    (target) =>
      target.interruptionReason !== "none" ||
      target.status === "grace"
  );
  if (supply) {
    return {
      reasonCode:
        supply.interruptionReason !== "none"
          ? supply.interruptionReason
          : "supply-grace",
      recoveryAction: "restore-supply"
    };
  }

  const project =
    snapshot.headquarters.project ??
    snapshot.settlement.project;
  if (
    project?.status === "waiting-materials" ||
    project?.status === "paused"
  ) {
    return {
      reasonCode: project.status,
      recoveryAction: "restore-supply"
    };
  }

  return null;
}

function recoveryActionForReason(
  reason: string
): RuntimeCivilizationFailure["recoveryAction"] {
  if (
    reason === "wrong-item" ||
    reason === "target-unknown" ||
    reason === "target-missing" ||
    reason === "target-unavailable" ||
    reason === "overdelivery" ||
    reason === "item-not-at-source" ||
    reason === "delivery-rejected"
  ) {
    return "inspect-logistics";
  }
  if (
    reason === "below-target-rate" ||
    reason === "grace-expired" ||
    reason === "supply-grace" ||
    reason === "waiting-materials" ||
    reason === "paused"
  ) {
    return "restore-supply";
  }
  if (
    reason === "technology-required" ||
    reason === "site-not-established" ||
    reason === "era-requirements-not-met"
  ) {
    return "complete-requirement";
  }
  return "retry-authorization";
}
