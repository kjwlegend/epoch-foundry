import type {
  Direction,
  BuildingSnapshot,
  BridgeDeliveryDiagnostic,
  CivilizationCommandResult,
  CivilizationAdvancedEraTransitionSnapshot,
  CivilizationEventEnvelope,
  CivilizationRequirementsSnapshot,
  CivilizationSnapshot,
  GridBounds,
  GridPosition,
  ResourceNodeSnapshot,
  SimulationSummarySnapshot,
  TechnologyResearchSnapshot,
  AchievementSnapshot
} from "@fluxloom/sim";
import type {
  ToolSelection
} from "./controllers/build-controller";
import type {
  BuildPreview
} from "./controllers/build-tool-model";
import type { Locale } from "../localization/messages";
import type {
  CoreKeyBindings
} from "./input/core-keybindings";
import type { RenderProfile } from "./preferences/browser-preferences-adapter";
import type { SaveManagementState } from "./session/game-session";
import type {
  LocalFlowDiagnostic
} from "./inspection/local-flow-diagnostic";
import type {
  SplitterFlowDiagnostic
} from "./inspection/splitter-flow-model";
import type {
  RuntimeAssetModuleProjection
} from "./assets/asset-module-model";
import type {
  RuntimeSolarCalendarViewModel
} from "./solar-calendar-view-model";
import type {
  RuntimeLightingPresentation
} from "./lighting-presentation-model";
import type {
  RuntimeAchievementCompletionQueueView
} from "./achievements/achievement-completion-queue";
import type {
  BuildFundingView,
  RuntimeHeadquartersStockpileView
} from "./stockpile/headquarters-stockpile-view";

export type RuntimePlacementPreview = BuildPreview & {
  readonly message: string;
  readonly funding: BuildFundingView | null;
};

export type RuntimeCivilizationRecoveryAction =
  | "complete-requirement"
  | "inspect-logistics"
  | "restore-supply"
  | "retry-authorization";

export interface RuntimeCivilizationFailure {
  readonly reasonCode: string;
  readonly recoveryAction: RuntimeCivilizationRecoveryAction;
}

export interface RuntimeCivilizationScenario {
  readonly scenarioId: string;
  readonly scenarioVersion: number;
  readonly seed: number;
  readonly playableBounds: GridBounds;
}

export interface RuntimeCivilizationView {
  readonly status: "available" | "unavailable";
  readonly unavailableReason: string | null;
  readonly scenario: RuntimeCivilizationScenario | null;
  readonly snapshot: CivilizationSnapshot | null;
  readonly requirements: CivilizationRequirementsSnapshot | null;
  /** Public qualification for the active post-Frontier era, when one exists. */
  readonly advancedTransition: CivilizationAdvancedEraTransitionSnapshot | null;
  readonly events: readonly CivilizationEventEnvelope[];
  readonly bridgeDiagnostics: readonly BridgeDeliveryDiagnostic[];
  readonly firstFailure: RuntimeCivilizationFailure | null;
  readonly lastCommandFailure: string | null;
}

export interface RuntimeCivilizationCommandOutcome {
  readonly result: CivilizationCommandResult | null;
  readonly snapshot: CivilizationSnapshot | null;
  readonly events: readonly CivilizationEventEnvelope[];
  /** True only after the current public query proves the requested mutation. */
  readonly committed: boolean;
}

export interface RuntimeMinimapResource {
  readonly position: GridPosition;
  readonly resourceNodeId: string;
}

export interface RuntimeMinimapStructure {
  readonly position: GridPosition;
  readonly buildingId: string;
  readonly kind: "building" | "transport";
  readonly direction: Direction;
}

export type RuntimeMinimapView =
  | {
      readonly status: "unavailable";
      readonly activeEraId: string | null;
    }
  | {
      readonly status: "available";
      readonly activeEraId: string;
      readonly worldBounds: GridBounds;
      readonly viewportBounds: GridBounds;
      readonly resources: readonly RuntimeMinimapResource[];
      readonly structures: readonly RuntimeMinimapStructure[];
      readonly revealedAreas: readonly GridBounds[];
      readonly headquarters: GridPosition;
      readonly outpost: GridPosition | null;
    };

export interface RuntimeView {
  readonly snapshot: SimulationSummarySnapshot;
  readonly selectedBuilding: BuildingSnapshot | null;
  readonly selectedResourceNode: ResourceNodeSnapshot | null;
  readonly selectedTool: ToolSelection;
  readonly selectedDirection: Direction;
  readonly placementPreview: RuntimePlacementPreview | null;
  readonly paused: boolean;
  readonly speed: number;
  readonly message: string;
  readonly selectedPosition: GridPosition | null;
  readonly keyboardCursorPosition: GridPosition | null;
  readonly worldCellSize: number | null;
  readonly localFlowDiagnostic: LocalFlowDiagnostic | null;
  readonly splitterFlowDiagnostic: SplitterFlowDiagnostic | null;
  readonly inspectionFocusPosition: GridPosition | null;
  readonly tutorialHintLevel: 0 | 1 | 2 | 3 | 4;
  readonly audioMuted: boolean;
  readonly audioVolume: number;
  readonly sfxMuted: boolean;
  readonly sfxVolume: number;
  readonly musicMuted: boolean;
  readonly musicVolume: number;
  readonly musicAvailable: boolean;
  readonly renderProfile: RenderProfile;
  readonly coreKeybindings: CoreKeyBindings;
  readonly locale: Locale;
  readonly saveManagement: SaveManagementState;
  readonly civilization: RuntimeCivilizationView;
  /**
   * Root-public Sim research query. Null means the Simulation instance seam is
   * not available yet; Content roadmap presentation remains independently
   * readable and must not be replaced by an empty dialog.
   */
  readonly technologyResearch: TechnologyResearchSnapshot | null;
  readonly achievements: AchievementSnapshot | null;
  readonly achievementCompletions: RuntimeAchievementCompletionQueueView;
  readonly headquartersStockpile: RuntimeHeadquartersStockpileView;
  readonly solarCalendar: RuntimeSolarCalendarViewModel;
  readonly lighting: RuntimeLightingPresentation;
  readonly minimap: RuntimeMinimapView;
  readonly assetModule: RuntimeAssetModuleProjection;
}
