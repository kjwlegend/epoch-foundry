import type { Page } from "@playwright/test";
import type {
  PlacementPreviewState
} from "./placement-preview-states";

export interface PlacementPreviewAuthority {
  readonly kind: "placement-preview" | "locked-tool";
  readonly mode: string | null;
  readonly allowed: string | null;
  readonly reason: string | null;
  readonly message: string;
  readonly locked: string | null;
  readonly pressed: string | null;
}

export async function establishPlacementPreviewState(
  page: Page,
  state: PlacementPreviewState
): Promise<void> {
  if (state.authority === "locked-tool") {
    await page
      .getByRole("button", {
        name: state.categoryName,
        exact: true
      })
      .click();
    const lockedTool = page.locator(
      `.tool-button[data-building-id="${state.buildingId}"][data-locked="true"]`
    );
    await lockedTool.click();
    return;
  }

  if (state.selection.type === "building") {
    await page
      .getByRole("button", {
        name: state.categoryName,
        exact: true
      })
      .click();
  }
  await page
    .getByRole("button", {
      name: state.toolName,
      exact: true
    })
    .click();
  const point = await worldCellPoint(page, state.position);
  await page.mouse.move(point.x, point.y);
  const preview = page.getByTestId("placement-preview");
  await preview.waitFor({ state: "visible" });
  await page.waitForFunction(
    ({ mode, allowed, reason }) => {
      const node = document.querySelector(
        '[data-testid="placement-preview"]'
      );
      return (
        node?.getAttribute("data-preview-mode") === mode &&
        node.getAttribute("data-preview-allowed") ===
          String(allowed) &&
        node.getAttribute("data-preview-reason") === reason
      );
    },
    state.expected
  );
}

export async function readPlacementPreviewAuthority(
  page: Page,
  state: PlacementPreviewState
): Promise<PlacementPreviewAuthority> {
  if (state.authority === "locked-tool") {
    return page.evaluate(
      ({ buildingId }) => {
        const tool = document.querySelector(
          `.tool-button[data-building-id="${buildingId}"][data-locked="true"]`
        );
        const notice = document.querySelector(
          '[aria-label="操作提示"]'
        );
        return {
          kind: "locked-tool" as const,
          mode: null,
          allowed: null,
          reason: null,
          message: notice?.textContent?.trim() ?? "",
          locked: tool?.getAttribute("data-locked") ?? null,
          pressed: tool?.getAttribute("aria-pressed") ?? null
        };
      },
      { buildingId: state.buildingId }
    );
  }

  return page.evaluate(() => {
    const preview = document.querySelector(
      '[data-testid="placement-preview"]'
    );
    return {
      kind: "placement-preview" as const,
      mode: preview?.getAttribute("data-preview-mode") ?? null,
      allowed:
        preview?.getAttribute("data-preview-allowed") ?? null,
      reason:
        preview?.getAttribute("data-preview-reason") ?? null,
      message: preview?.textContent?.trim() ?? "",
      locked: null,
      pressed: null
    };
  });
}

export function assertPlacementPreviewAuthority(
  state: PlacementPreviewState,
  authority: PlacementPreviewAuthority,
  captureId: string
): void {
  if (state.authority === "locked-tool") {
    if (
      authority.kind !== "locked-tool" ||
      authority.locked !== "true" ||
      authority.pressed !== "true" ||
      !authority.message.includes(state.expectedNoticeIncludes)
    ) {
      throw new Error(
        `${captureId} locked-tool authority mismatch: ${JSON.stringify(
          authority
        )}`
      );
    }
    return;
  }

  if (
    authority.kind !== "placement-preview" ||
    authority.mode !== state.expected.mode ||
    authority.allowed !== String(state.expected.allowed) ||
    authority.reason !== state.expected.reason ||
    !authority.message.includes(state.expected.messageIncludes)
  ) {
    throw new Error(
      `${captureId} placement-preview authority mismatch: ${JSON.stringify(
        authority
      )}`
    );
  }
}

async function worldCellPoint(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<{ readonly x: number; readonly y: number }> {
  return page.locator("canvas").evaluate((canvas, target) => {
    const rect = canvas.getBoundingClientRect();
    const screenWidth = Number(canvas.dataset.screenWidth);
    const screenHeight = Number(canvas.dataset.screenHeight);
    const worldX = Number(canvas.dataset.worldX);
    const worldY = Number(canvas.dataset.worldY);
    const zoom = Number(canvas.dataset.worldZoom);
    const values = [
      screenWidth,
      screenHeight,
      worldX,
      worldY,
      zoom
    ];
    if (
      values.some((value) => !Number.isFinite(value)) ||
      screenWidth <= 0 ||
      screenHeight <= 0
    ) {
      throw new Error("Canvas camera metadata is incomplete");
    }
    return {
      x:
        rect.left +
        ((worldX + target.x * 56 * zoom) / screenWidth) *
          rect.width,
      y:
        rect.top +
        ((worldY + target.y * 56 * zoom) / screenHeight) *
          rect.height
    };
  }, position);
}
