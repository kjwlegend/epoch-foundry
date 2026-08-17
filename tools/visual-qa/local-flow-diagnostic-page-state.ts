import type { Page } from "@playwright/test";
import type {
  LocalFlowConnectionStatus,
  LocalFlowDiagnosticFixtureDefinition,
  LocalFlowEntityKind,
  LocalFlowFailureReason
} from "./local-flow-diagnostic-fixtures";

export interface LocalFlowSlotAuthority {
  readonly index: number;
  readonly entityKind: LocalFlowEntityKind | string;
  readonly operatingState: string | null;
  readonly ariaCurrent: boolean;
  readonly firstFailure: boolean;
  readonly failureReason: LocalFlowFailureReason | string | null;
}

export interface LocalFlowDiagnosticAuthority {
  readonly firstFailureIndex: string | null;
  readonly slots: readonly LocalFlowSlotAuthority[];
  readonly connections: readonly {
    readonly index: number;
    readonly status: LocalFlowConnectionStatus | string | null;
  }[];
}

export async function waitForLocalFlowDiagnostic(
  page: Page
): Promise<void> {
  await page.locator(".local-flow-diagnostic").waitFor({
    state: "visible"
  });
}

export async function readLocalFlowDiagnosticAuthority(
  page: Page
): Promise<LocalFlowDiagnosticAuthority> {
  return page
    .locator(".local-flow-diagnostic")
    .evaluate((root) => {
      const slots = [
        ...root.querySelectorAll<HTMLElement>(
          "[data-flow-slot-index]"
        )
      ].map((slot) => ({
        index: Number(slot.dataset.flowSlotIndex),
        entityKind: slot.dataset.entityKind ?? "",
        operatingState:
          slot.dataset.operatingState ?? null,
        ariaCurrent:
          slot.getAttribute("aria-current") === "true",
        firstFailure:
          slot.dataset.firstFailure === "true",
        failureReason: slot.dataset.failureReason ?? null
      }));
      const connections = [
        ...root.querySelectorAll<HTMLElement>(
          ".local-flow-connection"
        )
      ].map((connection, index) => ({
        index,
        status: connection.dataset.connectionStatus ?? null
      }));
      return {
        firstFailureIndex:
          root.getAttribute("data-first-failure-index"),
        slots,
        connections
      };
    });
}

export function assertLocalFlowDiagnosticAuthority(
  fixture: LocalFlowDiagnosticFixtureDefinition,
  authority: LocalFlowDiagnosticAuthority,
  captureId: string
): void {
  if (authority.slots.length !== 3) {
    throw new Error(
      `${captureId} expected three flow slots; found ${authority.slots.length}`
    );
  }
  const slotIndexes = authority.slots.map(({ index }) => index);
  if (JSON.stringify(slotIndexes) !== JSON.stringify([0, 1, 2])) {
    throw new Error(
      `${captureId} flow slot indexes are not exactly 0,1,2: ${JSON.stringify(slotIndexes)}`
    );
  }
  const expectedKinds =
    fixture.groundTruth.expectedSlotEntityKinds;
  const actualKinds = authority.slots.map(
    ({ entityKind }) => entityKind
  );
  if (
    JSON.stringify(actualKinds) !==
    JSON.stringify(expectedKinds)
  ) {
    throw new Error(
      `${captureId} flow entity kinds mismatch: ${JSON.stringify({
        expected: expectedKinds,
        actual: actualKinds
      })}`
    );
  }
  if (
    authority.slots[0]?.operatingState !==
    fixture.groundTruth.selectedOperatingState
  ) {
    throw new Error(
      `${captureId} selected operating state ${String(
        authority.slots[0]?.operatingState
      )}, expected ${fixture.groundTruth.selectedOperatingState}`
    );
  }
  if (authority.connections.length !== 2) {
    throw new Error(
      `${captureId} expected two flow connections; found ${authority.connections.length}`
    );
  }
  const actualConnections = authority.connections.map(
    ({ status }) => status
  );
  if (
    JSON.stringify(actualConnections) !==
    JSON.stringify(
      fixture.groundTruth.expectedConnectionStatuses
    )
  ) {
    throw new Error(
      `${captureId} flow connection statuses mismatch: ${JSON.stringify(
        {
          expected:
            fixture.groundTruth.expectedConnectionStatuses,
          actual: actualConnections
        }
      )}`
    );
  }

  const currentSlots = authority.slots.filter(
    ({ ariaCurrent }) => ariaCurrent
  );
  if (currentSlots.length > 1) {
    throw new Error(
      `${captureId} has ${currentSlots.length} aria-current flow slots`
    );
  }
  const failureSlots = authority.slots.filter(
    ({ firstFailure }) => firstFailure
  );
  const expectedIndex =
    fixture.groundTruth.firstFailureIndex;
  const expectedRootValue =
    expectedIndex === null ? "none" : String(expectedIndex);
  if (authority.firstFailureIndex !== expectedRootValue) {
    throw new Error(
      `${captureId} root first failure ${String(
        authority.firstFailureIndex
      )}, expected ${expectedRootValue}`
    );
  }
  if (expectedIndex === null) {
    if (currentSlots.length !== 0 || failureSlots.length !== 0) {
      throw new Error(
        `${captureId} exposes a primary failure without fixture evidence`
      );
    }
    return;
  }
  if (
    currentSlots.length !== 1 ||
    failureSlots.length !== 1 ||
    currentSlots[0]?.index !== expectedIndex ||
    failureSlots[0]?.index !== expectedIndex
  ) {
    throw new Error(
      `${captureId} primary failure is not uniquely attached to slot ${expectedIndex}`
    );
  }
  if (
    currentSlots[0]?.failureReason !==
    fixture.groundTruth.failureReason
  ) {
    throw new Error(
      `${captureId} failure reason ${String(
        currentSlots[0]?.failureReason
      )}, expected ${String(
        fixture.groundTruth.failureReason
      )}`
    );
  }
}
