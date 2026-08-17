import type { Page } from "@playwright/test";
import { createHash } from "node:crypto";
import type { UiShellR71AbCaptureRecord } from
  "./ui-shell-r71-ab-capture-config";
import {
  UI_SHELL_R71_AB_CAPTURE_STABILITY,
  UI_SHELL_R71_AB_CAPTURE_STYLE_ATTRIBUTE,
  installUiShellR71AbCaptureEnvironment
} from "./ui-shell-r71-ab-capture-environment";
import { readUiShellR71AbCheckpoint } from
  "./ui-shell-r71-ab-checkpoint-state";

export interface UiShellR71AbPointerObservation {
  readonly x: 0;
  readonly y: 0;
  readonly activeElementBefore: string;
  readonly activeElementAfter: string;
  readonly semanticStateDigestBefore: string;
  readonly semanticStateDigestAfter: string;
  readonly hitTarget: {
    readonly descriptor: string;
    readonly tagName: string;
    readonly id: string;
    readonly className: string;
    readonly role: string | null;
  };
}

export interface UiShellR71AbStyleInstallObservation {
  readonly timing: "after-actions-and-neutral-pointer";
  readonly installedStyleCount: 1;
  readonly installedStylesheetSha256: string;
  readonly activeElementBefore: string;
  readonly activeElementAfter: string;
  readonly finalStateDigestBefore: string;
  readonly finalStateDigestAfter: string;
  readonly geometryDigestBefore: string;
  readonly geometryDigestAfter: string;
}

export async function observeUiShellR71AbNeutralPointer(
  page: Page,
  authority: UiShellR71AbCaptureRecord["fixture"]
): Promise<UiShellR71AbPointerObservation> {
  const semanticStateBefore = await readUiShellR71AbCheckpoint(
    page,
    authority,
    "afterActions"
  );
  const activeElementBefore = await activeElementDescription(page);
  await page.mouse.move(
    UI_SHELL_R71_AB_CAPTURE_STABILITY.neutralPointer.x,
    UI_SHELL_R71_AB_CAPTURE_STABILITY.neutralPointer.y
  );
  const observed = await page.evaluate(({ x, y }) => {
    const target = document.elementFromPoint(x, y);
    if (!target) throw new Error("neutral pointer hit target missing");
    return {
      activeElementAfter: describeElement(document.activeElement),
      hitTarget: {
        descriptor: describeElement(target),
        tagName: target.tagName.toLowerCase(),
        id: target.id,
        className: target instanceof HTMLElement
          ? target.className
          : target.getAttribute("class") ?? "",
        role: target.getAttribute("role")
      }
    };

    function describeElement(element: Element | null): string {
      if (!(element instanceof HTMLElement)) return "none";
      return element.id
        ? `#${element.id}`
        : element.dataset.categoryId ??
          element.dataset.groupId ??
          element.dataset.buildingId ??
          element.getAttribute("aria-label") ??
          element.tagName.toLowerCase();
    }
  }, UI_SHELL_R71_AB_CAPTURE_STABILITY.neutralPointer);
  const semanticStateAfter = await readUiShellR71AbCheckpoint(
    page,
    authority,
    "afterActions"
  );
  const semanticStateDigestBefore = semanticDigest(
    semanticStateBefore.finalState
  );
  const semanticStateDigestAfter = semanticDigest(
    semanticStateAfter.finalState
  );
  invariant(
    observed.activeElementAfter === activeElementBefore,
    "neutral pointer changed the real active element"
  );
  invariant(
    semanticStateDigestBefore === semanticStateDigestAfter,
    "neutral pointer changed semantic game or shell state"
  );
  return {
    x: 0,
    y: 0,
    activeElementBefore,
    semanticStateDigestBefore,
    semanticStateDigestAfter,
    ...observed
  };
}

export async function installAndVerifyUiShellR71AbStabilityStyle(
  page: Page,
  authority: UiShellR71AbCaptureRecord["fixture"]
): Promise<UiShellR71AbStyleInstallObservation> {
  const before = await readUiShellR71AbCheckpoint(
    page,
    authority,
    "afterActions"
  );
  await installUiShellR71AbCaptureEnvironment(page);
  const after = await readUiShellR71AbCheckpoint(
    page,
    authority,
    "afterActions"
  );
  const installedStyles = await page.locator(
    `style[${UI_SHELL_R71_AB_CAPTURE_STYLE_ATTRIBUTE}]`
  ).allTextContents();
  invariant(
    installedStyles.length === 1,
    `capture stability style count is ${installedStyles.length}, not 1`
  );
  const installedStylesheetSha256 = createHash("sha256")
    .update(Buffer.from(installedStyles[0] ?? ""))
    .digest("hex");
  invariant(
    installedStylesheetSha256 ===
      UI_SHELL_R71_AB_CAPTURE_STABILITY.stylesheet.sha256,
    "installed capture stability stylesheet differs from policy"
  );
  invariant(
    JSON.stringify(before.finalState) === JSON.stringify(after.finalState),
    "capture stability stylesheet changed final state or geometry"
  );
  invariant(
    before.evidence.activeElement === after.evidence.activeElement,
    "capture stability stylesheet changed the real active element"
  );
  return {
    timing: "after-actions-and-neutral-pointer",
    installedStyleCount: 1,
    installedStylesheetSha256,
    activeElementBefore: before.evidence.activeElement,
    activeElementAfter: after.evidence.activeElement,
    finalStateDigestBefore: before.evidence.finalStateDigestSha256,
    finalStateDigestAfter: after.evidence.finalStateDigestSha256,
    geometryDigestBefore: before.evidence.geometryDigestSha256,
    geometryDigestAfter: after.evidence.geometryDigestSha256
  };
}

async function activeElementDescription(page: Page): Promise<string> {
  return page.evaluate(() => {
    const active = document.activeElement;
    if (!(active instanceof HTMLElement)) return "none";
    return active.id
      ? `#${active.id}`
      : active.dataset.categoryId ??
        active.dataset.groupId ??
        active.dataset.buildingId ??
        active.getAttribute("aria-label") ??
        active.tagName.toLowerCase();
  });
}

function semanticDigest(
  state: Awaited<ReturnType<typeof readUiShellR71AbCheckpoint>>["finalState"]
): string {
  const {
    geometry: _geometry,
    toolDockCenterErrorPx: _toolDockCenterErrorPx,
    ...semanticState
  } = state;
  return createHash("sha256")
    .update(Buffer.from(JSON.stringify(semanticState)))
    .digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
