import type { Page } from "@playwright/test";

export async function worldCellCenter(
  page: Page,
  position: { readonly x: number; readonly y: number }
): Promise<{ readonly x: number; readonly y: number }> {
  return page.locator("canvas[data-world-ready]").evaluate(
    (element, target) => {
      const rect = element.getBoundingClientRect();
      const screenWidth = Number(element.dataset.screenWidth);
      const screenHeight = Number(element.dataset.screenHeight);
      const zoom = Number(element.dataset.worldZoom);
      const worldX = Number(element.dataset.worldX);
      const worldY = Number(element.dataset.worldY);
      if (
        !Number.isFinite(screenWidth) ||
        !Number.isFinite(screenHeight) ||
        !Number.isFinite(zoom) ||
        !Number.isFinite(worldX) ||
        !Number.isFinite(worldY) ||
        screenWidth <= 0 ||
        screenHeight <= 0 ||
        zoom <= 0
      ) {
        throw new Error("World canvas projection metadata is invalid");
      }
      return {
        x: rect.left +
          (target.x * 56 * zoom + worldX) *
            (rect.width / screenWidth),
        y: rect.top +
          (target.y * 56 * zoom + worldY) *
            (rect.height / screenHeight)
      };
    },
    position
  );
}
