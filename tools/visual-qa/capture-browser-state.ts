import type { Page } from "@playwright/test";

export interface RendererArtStatus {
  readonly requestedMachineArt: string | null;
  readonly actualMachineArt: string | null;
  readonly requestedExtractorArt: string | null;
  readonly actualExtractorArt: string | null;
  readonly fallback: string | null;
}

export interface SpecialistArtStatus {
  readonly requestedSpecialistArt: string | null;
  readonly actualSpecialistArt: string | null;
  readonly fallback: string | null;
}

export async function applyCaptureZoom(
  page: Page,
  zoom: "min" | "default" | "max"
): Promise<void> {
  if (zoom === "default") return;
  const label = zoom === "min" ? "缩小" : "放大";
  for (let index = 0; index < 5; index += 1) {
    await page.getByRole("button", { name: label }).click();
  }
}

export async function applyExactCaptureZoom(
  page: Page,
  targetZoom: number
): Promise<void> {
  if (!Number.isFinite(targetZoom) || targetZoom <= 0) {
    throw new Error("Capture zoom target must be positive and finite");
  }
  const worldCanvas = page.locator(
    'canvas[data-world-ready="true"]'
  );
  await worldCanvas.evaluate((canvas, expectedZoom) => {
    const captureCanvas = canvas as HTMLCanvasElement;
    const currentZoom = Number(captureCanvas.dataset.worldZoom);
    if (!Number.isFinite(currentZoom) || currentZoom <= 0) {
      throw new Error("Capture canvas has no valid world zoom");
    }
    if (Math.abs(currentZoom - expectedZoom) <= 0.000_001) {
      return;
    }
    const bounds = captureCanvas.getBoundingClientRect();
    const deltaY =
      -Math.log(expectedZoom / currentZoom) / 0.0012;
    captureCanvas.dispatchEvent(
      new WheelEvent("wheel", {
        bubbles: true,
        cancelable: true,
        clientX: bounds.left + bounds.width / 2,
        clientY: bounds.top + bounds.height / 2,
        deltaY
      })
    );
  }, targetZoom);
  await page.waitForFunction(
    (expectedZoom) => {
      const value = Number(
        document.querySelector<HTMLCanvasElement>(
          'canvas[data-world-ready="true"]'
        )?.dataset.worldZoom
      );
      return (
        Number.isFinite(value) &&
        Math.abs(value - expectedZoom) <= 0.000_001
      );
    },
    targetZoom
  );
}

export async function assertRequestedArtLoaded(
  page: Page
): Promise<RendererArtStatus> {
  const status = await readRendererArtStatus(page);
  if (
    status.fallback ||
    !status.requestedMachineArt ||
    !status.actualMachineArt ||
    !status.requestedExtractorArt ||
    !status.actualExtractorArt ||
    status.requestedMachineArt !== status.actualMachineArt ||
    status.requestedExtractorArt !== status.actualExtractorArt
  ) {
    throw new Error(
      `Requested candidate art was not loaded; no candidate evidence was generated: ${JSON.stringify(
        status
      )}`
    );
  }
  return status;
}

export async function readRendererArtStatus(
  page: Page
): Promise<RendererArtStatus> {
  return page.evaluate(() => {
    const dataset = document.documentElement.dataset;
    return {
      requestedMachineArt: dataset.machineArtRequested ?? null,
      actualMachineArt: dataset.machineArt ?? null,
      requestedExtractorArt:
        dataset.extractorArtRequested ?? null,
      actualExtractorArt: dataset.extractorArt ?? null,
      fallback: dataset.machineArtFallback ?? null
    };
  });
}

export async function assertRequestedSpecialistArtLoaded(
  page: Page
): Promise<SpecialistArtStatus> {
  const status = await readSpecialistArtStatus(page);
  if (
    status.fallback ||
    !status.requestedSpecialistArt ||
    !status.actualSpecialistArt ||
    status.requestedSpecialistArt !== status.actualSpecialistArt
  ) {
    throw new Error(
      `Requested specialist art was not loaded; no candidate evidence was generated: ${JSON.stringify(
        status
      )}`
    );
  }
  return status;
}

export async function readSpecialistArtStatus(
  page: Page
): Promise<SpecialistArtStatus> {
  return page.evaluate(() => {
    const dataset = document.documentElement.dataset;
    return {
      requestedSpecialistArt:
        dataset.specialistArtRequested ?? null,
      actualSpecialistArt: dataset.specialistArt ?? null,
      fallback: dataset.specialistArtFallback ?? null
    };
  });
}

export async function readCaptureMetadata(page: Page): Promise<{
  readonly camera: {
    readonly zoom: number;
    readonly worldX: number;
    readonly worldY: number;
  };
  readonly ui: {
    readonly inspectorOpen: boolean;
    readonly technologyVisible: boolean;
    readonly missionVisible: boolean;
  };
  readonly fontStatus: string;
  readonly art: RendererArtStatus;
}> {
  return page.evaluate(() => {
    const canvas =
      document.querySelector<HTMLCanvasElement>(
        'canvas[data-world-ready="true"]'
      ) ?? document.querySelector("canvas");
    if (!canvas) throw new Error("Visual QA canvas is missing");
    const inspector = document.querySelector(
      ".building-inspector"
    );
    const technology = document.querySelector(
      ".technology-track"
    );
    const mission = document.querySelector(".mission-card");
    const inspectorStyle =
      inspector instanceof HTMLElement
        ? getComputedStyle(inspector)
        : null;
    const technologyStyle =
      technology instanceof HTMLElement
        ? getComputedStyle(technology)
        : null;
    const missionStyle =
      mission instanceof HTMLElement
        ? getComputedStyle(mission)
        : null;
    return {
      camera: {
        zoom: Number(canvas.dataset.worldZoom),
        worldX: Number(canvas.dataset.worldX),
        worldY: Number(canvas.dataset.worldY)
      },
      ui: {
        inspectorOpen:
          inspector instanceof HTMLElement &&
          inspectorStyle?.display !== "none" &&
          inspectorStyle?.visibility !== "hidden" &&
          inspector.getBoundingClientRect().width > 0,
        technologyVisible:
          technology instanceof HTMLElement &&
          technologyStyle?.display !== "none" &&
          technologyStyle?.visibility !== "hidden" &&
          technology.getBoundingClientRect().width > 0,
        missionVisible:
          mission instanceof HTMLElement &&
          missionStyle?.display !== "none" &&
          missionStyle?.visibility !== "hidden" &&
          mission.getBoundingClientRect().width > 0
      },
      fontStatus: document.fonts.status,
      art: {
        requestedMachineArt:
          document.documentElement.dataset.machineArtRequested ??
          null,
        actualMachineArt:
          document.documentElement.dataset.machineArt ?? null,
        requestedExtractorArt:
          document.documentElement.dataset.extractorArtRequested ??
          null,
        actualExtractorArt:
          document.documentElement.dataset.extractorArt ?? null,
        fallback:
          document.documentElement.dataset.machineArtFallback ??
          null
      }
    };
  });
}
