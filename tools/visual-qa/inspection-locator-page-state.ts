import type { Page } from "@playwright/test";
import type { GridPosition } from "@fluxloom/sim";
import type {
  InspectionLocatorCapturePlan
} from "./inspection-locator-capture-config";

export interface InspectionLocatorAuthority {
  readonly locatorCount: number;
  readonly slotIndex: number | null;
  readonly position: string | null;
  readonly failure: boolean;
  readonly failureText: string | null;
  readonly selectedPosition: string | null;
  readonly inspectionFocusPosition: string | null;
  readonly buildingInspectorCount: number;
  readonly localFlowDiagnosticCount: number;
  readonly worldZoom: number;
}

export async function activateInspectionLocator(
  page: Page,
  plan: InspectionLocatorCapturePlan
): Promise<void> {
  const slot = page.locator(
    `.local-flow-diagnostic [data-flow-slot-index="${plan.scenario.slotIndex}"]`
  );
  await slot.waitFor({ state: "visible" });
  if ((await slot.getAttribute("data-can-locate")) !== "true") {
    throw new Error(`${plan.id} target flow slot cannot locate`);
  }
  await slot.click();
  await page.locator(".inspection-locator").waitFor({
    state: "visible"
  });
  await page.locator(".building-inspector").waitFor({
    state: "detached"
  });
}

export async function readInspectionLocatorAuthority(
  page: Page
): Promise<InspectionLocatorAuthority> {
  return page.evaluate(() => {
    const root = document.querySelector<HTMLElement>(
      ".inspection-locator"
    );
    const shell = document.querySelector<HTMLElement>(
      ".game-shell"
    );
    const canvas = document.querySelector<HTMLCanvasElement>(
      "canvas"
    );
    return {
      locatorCount: document.querySelectorAll(
        ".inspection-locator"
      ).length,
      slotIndex: root?.dataset.locatorSlotIndex
        ? Number(root.dataset.locatorSlotIndex)
        : null,
      position: root?.dataset.locatorPosition ?? null,
      failure: root?.dataset.locatorFailure === "true",
      failureText:
        root
          ?.querySelector<HTMLElement>(
            ".inspection-locator-copy em"
          )
          ?.textContent?.trim() ?? null,
      selectedPosition:
        shell?.dataset.selectedPosition ?? null,
      inspectionFocusPosition:
        shell?.dataset.inspectionFocusPosition ?? null,
      buildingInspectorCount: document.querySelectorAll(
        ".building-inspector"
      ).length,
      localFlowDiagnosticCount: document.querySelectorAll(
        ".local-flow-diagnostic"
      ).length,
      worldZoom: Number(canvas?.dataset.worldZoom)
    };
  });
}

export function assertInspectionLocatorAuthority(
  plan: InspectionLocatorCapturePlan,
  authority: InspectionLocatorAuthority
): void {
  const expectedTarget = positionKey(
    plan.scenario.targetPosition
  );
  const expectedSelection = positionKey(
    plan.fixture.focusPosition
  );
  if (authority.locatorCount !== 1) {
    throw new Error(
      `${plan.id} expected one locator; found ${authority.locatorCount}`
    );
  }
  if (authority.slotIndex !== plan.scenario.slotIndex) {
    throw new Error(
      `${plan.id} locator slot ${String(
        authority.slotIndex
      )}, expected ${plan.scenario.slotIndex}`
    );
  }
  if (authority.position !== expectedTarget) {
    throw new Error(
      `${plan.id} locator position ${String(
        authority.position
      )}, expected ${expectedTarget}`
    );
  }
  if (!authority.failure) {
    throw new Error(
      `${plan.id} locator lost its first-failure state`
    );
  }
  if (
    !authority.failureText?.includes(
      plan.scenario.expectedFailureCopy
    )
  ) {
    throw new Error(
      `${plan.id} locator failure copy does not match fixture authority`
    );
  }
  if (authority.selectedPosition !== expectedSelection) {
    throw new Error(
      `${plan.id} changed runtime selection from ${expectedSelection} to ${String(
        authority.selectedPosition
      )}`
    );
  }
  if (authority.inspectionFocusPosition !== expectedTarget) {
    throw new Error(
      `${plan.id} inspection focus ${String(
        authority.inspectionFocusPosition
      )}, expected ${expectedTarget}`
    );
  }
  if (
    authority.buildingInspectorCount !== 0 ||
    authority.localFlowDiagnosticCount !== 0
  ) {
    throw new Error(
      `${plan.id} left the large inspector mounted behind the locator`
    );
  }
  if (Math.abs(authority.worldZoom - 0.5) > 0.000_001) {
    throw new Error(
      `${plan.id} world zoom ${authority.worldZoom}, expected 0.5`
    );
  }
}

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}
