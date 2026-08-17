import type { Page } from "@playwright/test";
import type {
  UiShellR71AbCaptureRecord,
  UiShellR71AbDefinition,
  UiShellR71AbFinalState,
  UiShellR71AbMode
} from "./ui-shell-r71-ab-capture-config";

const INSPECTION_BUILDING_ID =
  "building.processor.material-converter" as const;

export async function waitForUiShellR71AbReady(
  page: Page
): Promise<void> {
  await page.waitForFunction(() => {
    const root = document.documentElement;
    return root.dataset.visualQaReady === "true" &&
      root.dataset.uiShellAtlas === "ready" &&
      root.dataset.uiShellAtlasVariant === "atlas-v2" &&
      document.querySelector('canvas[data-world-ready="true"]') !== null;
  });
}

export async function readUiShellR71AbFinalState(
  page: Page,
  authority: UiShellR71AbCaptureRecord["fixture"]
): Promise<UiShellR71AbFinalState> {
  return page.evaluate(({ buildingId, inspectedPosition }) => {
    const visible = (element: Element | null): element is HTMLElement => {
      if (!(element instanceof HTMLElement)) return false;
      const rect = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return rect.width > 0 && rect.height > 0 &&
        style.display !== "none" && style.visibility !== "hidden";
    };
    const rect = (selector: string) => {
      const element = document.querySelector<HTMLElement>(selector);
      if (!element) return null;
      const bounds = element.getBoundingClientRect();
      return {
        left: bounds.left,
        top: bounds.top,
        right: bounds.right,
        bottom: bounds.bottom,
        width: bounds.width,
        height: bounds.height
      };
    };
    const shell = document.querySelector<HTMLElement>(".game-shell");
    if (!shell) throw new Error("game shell missing");
    const shellStyle = getComputedStyle(shell);
    const numberToken = (name: string) => {
      const value = shellStyle.getPropertyValue(name).trim();
      return value === "" ? null : Number.parseFloat(value);
    };
    const catalog = document.querySelector<HTMLElement>(
      "#build-catalog-panel"
    );
    const inspector = document.querySelector<HTMLElement>(
      ".building-inspector"
    );
    const inspectorOpen = visible(inspector);
    const catalogOpen = visible(catalog);
    const geometry = {
      status: rect(".loom-status-beam"),
      technology: rect(".technology-track"),
      catalog: rect("#build-catalog-panel"),
      inspector: rect(".building-inspector"),
      tutorial: rect(".tutorial-panel"),
      hint: rect(".hint-strip"),
      dock: rect(".tool-dock")
    };
    const left = numberToken("--r7-world-left");
    const right = numberToken("--r7-world-right");
    const dock = geometry.dock;
    const dockError = left === null || right === null || !dock
      ? null
      : Math.abs(
          (dock.left + dock.right) / 2 -
          (left + window.innerWidth - right) / 2
        );
    const active = document.activeElement;
    const activeDescription = active instanceof HTMLElement
      ? active.id
        ? `#${active.id}`
        : active.dataset.categoryId ??
          active.dataset.groupId ??
          active.dataset.buildingId ??
          active.getAttribute("aria-label") ??
          active.tagName.toLowerCase()
      : "none";
    const selectedPosition = shell.dataset.selectedPosition ?? "";
    return {
      activeElement: activeDescription,
      selectedPosition,
      inspectionBuildingDefinitionId:
        inspectorOpen && selectedPosition === inspectedPosition
          ? buildingId
          : null,
      inspectorOpen,
      inspectorHeading: inspectorOpen
        ? inspector?.querySelector("h2")?.textContent?.trim() ?? null
        : null,
      catalogOpen,
      catalogLevel: catalogOpen
        ? (catalog?.dataset.catalogLevel as
            "categories" | "groups" | "entries")
        : "closed",
      catalogContentIds: catalogOpen
        ? Array.from(catalog.querySelectorAll<HTMLElement>(
            "[data-category-id], [data-group-id], [data-building-id]"
          )).filter(visible).map((element) =>
            element.dataset.categoryId ??
            element.dataset.groupId ??
            element.dataset.buildingId ?? ""
          )
        : [],
      technologyTrackVisible: visible(
        document.querySelector(".technology-track")
      ),
      r7Token: (shell.dataset.uiShellR7 ?? "") as
        "" | "safe-frame",
      r7CatalogOpen: (shell.dataset.r7CatalogOpen ?? "") as
        "" | "true" | "false",
      r7InspectorOpen: (shell.dataset.r7InspectorOpen ?? "") as
        "" | "true" | "false",
      worldSafeInsets: {
        left,
        right,
        top: numberToken("--r7-world-top"),
        bottom: numberToken("--r7-world-bottom")
      },
      geometry,
      toolDockCenterErrorPx: dockError
    };
  }, {
    buildingId: authority.inspectionBuildingDefinitionId,
    inspectedPosition:
      `${authority.inspectionPosition.x},${authority.inspectionPosition.y}`
  });
}

export function assertUiShellR71AbFinalState(
  mode: UiShellR71AbMode,
  definition: UiShellR71AbDefinition,
  state: UiShellR71AbFinalState
): void {
  const expectedCatalog = definition.catalogAction !== "none";
  const expectedInspector = definition.inspectorAction &&
    (definition.catalogAction === "none" || mode === "candidate");
  invariant(
    state.catalogOpen === expectedCatalog,
    `${mode}/${definition.pairId}: catalog outcome differs`
  );
  invariant(
    state.inspectorOpen === expectedInspector,
    `${mode}/${definition.pairId}: inspector outcome differs`
  );
  const expectedLevel = definition.catalogAction === "short"
    ? "entries"
    : definition.catalogAction === "long" ? "categories" : "closed";
  invariant(
    state.catalogLevel === expectedLevel,
    `${mode}/${definition.pairId}: catalog level differs`
  );
  invariant(
    expectedInspector
      ? state.selectedPosition === "-2,-1" &&
        state.inspectionBuildingDefinitionId === INSPECTION_BUILDING_ID &&
        state.inspectorHeading === "材料转换器"
      : state.inspectionBuildingDefinitionId === null,
    `${mode}/${definition.pairId}: real inspection authority differs`
  );
  if (mode === "candidate") {
    invariant(
      state.r7Token === "safe-frame",
      `${definition.pairId}: R7 token missing`
    );
    invariant(
      state.worldSafeInsets.left !== null,
      `${definition.pairId}: R7 insets missing`
    );
    invariant(
      (state.toolDockCenterErrorPx ?? Infinity) <= 1,
      `${definition.pairId}: tool dock is not world-safe centered`
    );
    return;
  }
  invariant(
    state.r7Token === "",
    `${definition.pairId}: R7 token leaked into baseline`
  );
  invariant(
    Object.values(state.worldSafeInsets).every((value) => value === null),
    `${definition.pairId}: R7 CSS variables leaked into baseline`
  );
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
