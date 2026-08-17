import type { Browser } from "@playwright/test";
import { UI_SHELL_R712_CANDIDATE_PATH } from
  "./ui-shell-r712-accessibility-contract";
import {
  activeUiShellR712Element,
  assertUiShellR712NoPageFailures,
  openUiShellR712AuditPage,
  resumeUiShellR712Fixture,
  settleUiShellR712AuditPage,
  waitForUiShellR712CatalogLevel
} from "./ui-shell-r712-accessibility-browser";
import {
  assertUiShellR712TechnologyContract,
  exactUiShellR712TechnologySnapshot,
  readUiShellR712HiddenTechnology,
  readUiShellR712TechnologySnapshot,
  type UiShellR712HiddenTechnology,
  type UiShellR712TechnologySnapshot
} from "./ui-shell-r712-accessibility-technology";

const EXPECTED_FIRST_CATEGORY = "build-category.gathering";

export interface UiShellR712KeyboardEvidence {
  readonly keyBOpenCategoryFocus: string;
  readonly enterGroupFocus: string;
  readonly escapeCategoryFocus: string;
  readonly escapeCloseFocusId: "build-catalog-toggle";
  readonly keyBReopenCategoryFocus: string;
  readonly keyBCloseFocusId: "build-catalog-toggle";
  readonly stagedEscapePath: "group -> category -> closed";
  readonly technologyClosed: UiShellR712TechnologySnapshot;
  readonly technologyOpen: UiShellR712HiddenTechnology;
  readonly exactRestoreAfterEscape: true;
  readonly exactRestoreAfterKeyB: true;
  readonly pageErrors: 0;
  readonly consoleErrors: 0;
  readonly failedRequests: 0;
}

export async function probeUiShellR712KeyboardAndAx(
  browser: Browser,
  origin: string
): Promise<UiShellR712KeyboardEvidence> {
  const audit = await openUiShellR712AuditPage(
    browser,
    origin,
    UI_SHELL_R712_CANDIDATE_PATH,
    { viewport: { width: 1_440, height: 900 }, reducedMotion: "reduce" }
  );
  const cdp = await audit.context.newCDPSession(audit.page);
  await cdp.send("Accessibility.enable");
  try {
    await resumeUiShellR712Fixture(audit.page);
    await settleUiShellR712AuditPage(audit.page);
    const technologyClosed = await readUiShellR712TechnologySnapshot(
      audit.page,
      cdp
    );
    assertUiShellR712TechnologyContract(technologyClosed);

    await audit.page.keyboard.press("KeyB");
    await waitForUiShellR712CatalogLevel(audit.page, "categories");
    const keyBOpen = await activeUiShellR712Element(audit.page);
    invariant(
      keyBOpen.semanticId === EXPECTED_FIRST_CATEGORY,
      "KeyB did not focus the first category"
    );
    const technologyOpen = await readUiShellR712HiddenTechnology(
      audit.page,
      cdp
    );

    await audit.page.keyboard.press("Enter");
    await waitForUiShellR712CatalogLevel(audit.page, "groups");
    const group = await activeUiShellR712Element(audit.page);
    const firstGroup = await audit.page.locator("[data-group-id]").first()
      .getAttribute("data-group-id");
    invariant(
      group.semanticId !== "" && group.semanticId === firstGroup,
      "Enter did not focus the first group"
    );

    await audit.page.keyboard.press("Escape");
    await waitForUiShellR712CatalogLevel(audit.page, "categories");
    const categoryAfterEscape = await activeUiShellR712Element(audit.page);
    invariant(
      categoryAfterEscape.semanticId === EXPECTED_FIRST_CATEGORY,
      "Escape did not restore category focus"
    );
    await audit.page.keyboard.press("Escape");
    await waitForUiShellR712CatalogLevel(audit.page, "closed");
    const closedAfterEscape = await activeUiShellR712Element(audit.page);
    invariant(
      closedAfterEscape.id === "build-catalog-toggle",
      "Escape did not restore catalog-toggle focus"
    );
    const restoredAfterEscape = await readUiShellR712TechnologySnapshot(
      audit.page,
      cdp
    );
    invariant(
      exactUiShellR712TechnologySnapshot(
        technologyClosed,
        restoredAfterEscape
      ),
      "technology subtree did not restore exactly after Escape"
    );

    await audit.page.keyboard.press("KeyB");
    await waitForUiShellR712CatalogLevel(audit.page, "categories");
    const reopened = await activeUiShellR712Element(audit.page);
    invariant(
      reopened.semanticId === EXPECTED_FIRST_CATEGORY,
      "second KeyB did not focus the first category"
    );
    await audit.page.keyboard.press("KeyB");
    await waitForUiShellR712CatalogLevel(audit.page, "closed");
    const closedAfterKeyB = await activeUiShellR712Element(audit.page);
    invariant(
      closedAfterKeyB.id === "build-catalog-toggle",
      "KeyB close did not restore catalog-toggle focus"
    );
    const restoredAfterKeyB = await readUiShellR712TechnologySnapshot(
      audit.page,
      cdp
    );
    invariant(
      exactUiShellR712TechnologySnapshot(technologyClosed, restoredAfterKeyB),
      "technology subtree did not restore exactly after KeyB"
    );
    assertUiShellR712NoPageFailures("keyboard-ax", audit.journal);
    return {
      keyBOpenCategoryFocus: keyBOpen.semanticId,
      enterGroupFocus: group.semanticId,
      escapeCategoryFocus: categoryAfterEscape.semanticId,
      escapeCloseFocusId: "build-catalog-toggle",
      keyBReopenCategoryFocus: reopened.semanticId,
      keyBCloseFocusId: "build-catalog-toggle",
      stagedEscapePath: "group -> category -> closed",
      technologyClosed,
      technologyOpen,
      exactRestoreAfterEscape: true,
      exactRestoreAfterKeyB: true,
      pageErrors: 0,
      consoleErrors: 0,
      failedRequests: 0
    };
  } finally {
    await cdp.detach();
    await audit.context.close();
  }
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
