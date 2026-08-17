import type { Page } from "@playwright/test";
import { createHash } from "node:crypto";
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  type GridPosition
} from "@fluxloom/sim";
import {
  isCandidateAtlasRequest
} from "./local-flow-diagnostic-browser-readiness";

export interface InspectionLocatorBrowserIssues {
  readonly consoleErrors: string[];
  readonly pageErrors: string[];
  readonly candidateAtlasRequestCount: () => number;
}

export function observeInspectionLocatorBrowserIssues(
  page: Page
): InspectionLocatorBrowserIssues {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  let candidateAtlasRequests = 0;
  page.on("request", (request) => {
    if (isCandidateAtlasRequest(request.url())) {
      candidateAtlasRequests += 1;
    }
  });
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });
  return {
    consoleErrors,
    pageErrors,
    candidateAtlasRequestCount: () =>
      candidateAtlasRequests
  };
}

export async function requiredInitialSelection(
  page: Page,
  expected: GridPosition,
  captureId: string
): Promise<string> {
  const actual = await page
    .locator(".game-shell")
    .getAttribute("data-selected-position");
  const expectedValue = `${expected.x},${expected.y}`;
  if (actual !== expectedValue) {
    throw new Error(
      `${captureId} initial selection ${String(
        actual
      )}, expected ${expectedValue}`
    );
  }
  return actual;
}

export function assertCurrentLocatorFixture(
  serialized: string,
  captureId: string
): void {
  const value: unknown = JSON.parse(serialized);
  if (
    typeof value !== "object" ||
    value === null ||
    !("schemaVersion" in value) ||
    value.schemaVersion !== CURRENT_SAVE_SCHEMA_VERSION
  ) {
    throw new Error(
      `${captureId} did not install a schema V${CURRENT_SAVE_SCHEMA_VERSION} fixture`
    );
  }
}

export function assertLocatorPngDimensions(
  png: Buffer,
  width: number,
  height: number,
  captureId: string
): void {
  if (
    png.readUInt32BE(16) !== width ||
    png.readUInt32BE(20) !== height
  ) {
    throw new Error(
      `${captureId} screenshot dimensions do not match its viewport`
    );
  }
}

export function locatorSha256(
  value: string | Uint8Array
): string {
  return createHash("sha256").update(value).digest("hex");
}
