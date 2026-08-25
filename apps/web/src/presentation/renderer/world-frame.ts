import type {
  Direction,
  CivilizationSnapshot,
  GridPosition,
  SimulationWorldSnapshot
} from "@fluxloom/sim";
import type {
  RuntimeEraId
} from "../../application/civilization/era-id";
import type {
  ToolSelection
} from "../../application/controllers/build-controller";
import type {
  BuildPreview,
  DemolishAreaPreview
} from "../../application/controllers/build-tool-model";
import type {
  RuntimeSolarCalendarViewModel
} from "../../application/solar-calendar-view-model";
import type {
  RuntimeLightingPresentation
} from "../../application/lighting-presentation-model";

export interface RenderFrame {
  readonly snapshot: SimulationWorldSnapshot;
  /** Presentation-only simulated seconds. Advances with game speed and freezes while paused. */
  readonly presentationTimeSeconds: number;
  readonly simulationPaused: boolean;
  /** Same authoritative tick projection consumed by the Preact HUD. */
  readonly solarCalendar: RuntimeSolarCalendarViewModel;
  /** Same-revision ambient and presentation-only carriers. */
  readonly lighting: RuntimeLightingPresentation;
  readonly hovered: GridPosition | null;
  readonly selectedTool: ToolSelection;
  readonly selectedDirection: Direction;
  readonly preview: BuildPreview | null;
  readonly demolishAreaPreview?: DemolishAreaPreview | null;
  readonly selectedPosition: GridPosition | null;
  readonly inspectionFocusPosition: GridPosition | null;
  readonly tutorialStepId: string;
  /** Authoritative civilization query used by identity-layer settlement visuals. */
  readonly civilizationSnapshot?: CivilizationSnapshot | null;
  /** Authoritative civilization era used only to select a published HQ visual. */
  readonly headquartersEraId?: RuntimeEraId | null;
}
