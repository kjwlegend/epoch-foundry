import type { Page } from "@playwright/test";
import { UI_SHELL_AB_ATLAS_MARKER } from
  "./ui-shell-ab-capture-config";

export interface UiShellAbPageJournal {
  readonly pageErrors: string[];
  readonly consoleErrors: string[];
  readonly atlasRequests: string[];
  readonly failedAtlasRequests: string[];
}

export function observeUiShellAbPage(
  page: Page
): UiShellAbPageJournal {
  const journal: UiShellAbPageJournal = {
    pageErrors: [],
    consoleErrors: [],
    atlasRequests: [],
    failedAtlasRequests: []
  };
  page.on("pageerror", (error) => journal.pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      journal.consoleErrors.push(message.text());
    }
  });
  page.on("request", (request) => {
    if (request.url().includes(UI_SHELL_AB_ATLAS_MARKER)) {
      journal.atlasRequests.push(new URL(request.url()).pathname);
    }
  });
  page.on("requestfailed", (request) => {
    if (request.url().includes(UI_SHELL_AB_ATLAS_MARKER)) {
      journal.failedAtlasRequests.push(
        `${new URL(request.url()).pathname}: ${
          request.failure()?.errorText ?? "unknown"
        }`
      );
    }
  });
  return journal;
}

export function assertNoUiShellAbPageFailures(
  id: string,
  journal: UiShellAbPageJournal
): void {
  const failures = [
    ...journal.pageErrors.map((message) => `pageerror: ${message}`),
    ...journal.consoleErrors.map((message) => `console: ${message}`),
    ...journal.failedAtlasRequests.map((message) => `request: ${message}`)
  ];
  if (failures.length > 0) {
    throw new Error(`${id}: ${failures.join(" | ")}`);
  }
}
