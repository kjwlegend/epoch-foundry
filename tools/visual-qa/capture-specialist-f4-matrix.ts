import {
  chromium,
  expect,
  type Browser,
  type Page
} from "@playwright/test";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import type {
  Direction,
  GridPosition,
  SaveGame
} from "@fluxloom/sim";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import {
  closeStaticBuildServer,
  startStaticBuildServer
} from "../runtime-benchmark/static-build-server";
import {
  installVisualFixture,
  readInstalledVisualFixture
} from "./browser-fixture-storage";
import {
  applyExactCaptureZoom,
  assertRequestedArtLoaded,
  assertRequestedSpecialistArtLoaded,
  readCaptureMetadata
} from "./capture-browser-state";
import {
  F4_FORESTRY_ANCHOR,
  F4_FORESTRY_SECONDARY,
  F4_DEEP_ANCHOR,
  F4_SURFACE_ANCHOR,
  F4_SURFACE_WEST_SECONDARY,
  createF4DeepDirectionFixture,
  createF4ForestryActivityFixtures,
  createF4ForestryDirectionFixture,
  createF4ForestryFixture,
  createF4ForestryRecoveryFrames,
  createF4OverviewFixture,
  createF4SurfaceDirectionFixture,
  createF4UnlockedFixture,
  type SpecialistF4Fixture
} from "./specialist-f4-fixtures";
import {
  extractorArtFromEnvironment,
  machineArtFromEnvironment,
  machineArtQuery,
  specialistArtFromEnvironment
} from "./visual-capture-config";

type F4Action =
  | { readonly type: "none" }
  | {
      readonly type: "preview";
      readonly buildingId:
        | "building.extractor.forestry"
        | "building.extractor.surface-mine";
      readonly position: GridPosition;
      readonly expectedAllowed: boolean;
      readonly expectedReason:
        | "none"
        | "occupied"
        | "extractor-wrong-resource";
    }
  | {
      readonly type: "keyboard-preview";
      readonly buildingId: "building.extractor.forestry";
      readonly hotkey: "Digit3";
      readonly position: GridPosition;
      readonly expectedAllowed: true;
      readonly expectedReason: "none";
    }
  | {
      readonly type: "inspect-secondary";
      readonly position: GridPosition;
      readonly expectedAnchor: GridPosition;
      readonly expectedSourceCount: number;
      readonly expectedState?: string;
    }
  | {
      readonly type: "demolish-secondary";
      readonly position: GridPosition;
      readonly expectedAnchor: GridPosition;
    };

interface F4CaptureVariant {
  readonly id:
    | "desktop-zoom-050"
    | "desktop-zoom-100"
    | "desktop-zoom-180"
    | "desktop-zoom-050-achromatopsia"
    | "desktop-zoom-100-contrast-more"
    | "narrow-default";
  readonly viewport: {
    readonly width: number;
    readonly height: number;
  };
  readonly deviceScaleFactor: number;
  readonly worldZoom: number;
  readonly visionDeficiency?: "achromatopsia";
  readonly contrast?: "more";
}

interface F4CapturePlan {
  readonly id: string;
  readonly fixture: SpecialistF4Fixture;
  readonly variant: F4CaptureVariant;
  readonly action: F4Action;
  readonly worldFocus: GridPosition | null;
  readonly inspectorFocus: GridPosition | null;
}

const ROUND_ID =
  process.env.FLUXLOOM_VISUAL_ROUND ?? "r-8c41e7b2";
const OUTPUT_ROOT = path.resolve(
  "artifacts",
  "visual-qa",
  ROUND_ID
);
const CAPTURE_ROOT = path.join(OUTPUT_ROOT, "captures");
const CONTACT_SHEET_ROOT = path.join(
  OUTPUT_ROOT,
  "contact-sheets"
);
const MACHINE_ART = machineArtFromEnvironment();
const EXTRACTOR_ART = extractorArtFromEnvironment();
const SPECIALIST_ART = specialistArtFromEnvironment();
const F5_MATRIX =
  process.env.FLUXLOOM_SPECIALIST_F5_MATRIX === "1";
const requestedStates = parseRequestedStates(
  process.env.FLUXLOOM_F4_VISUAL_STATES
);

const desktop100 = variant(
  "desktop-zoom-100",
  1,
  1_440,
  900
);
const desktop050 = variant(
  "desktop-zoom-050",
  0.5,
  1_440,
  900
);
const desktop180 = variant(
  "desktop-zoom-180",
  1.8,
  1_440,
  900
);
const desktop050Achromatopsia = variant(
  "desktop-zoom-050-achromatopsia",
  0.5,
  1_440,
  900,
  { visionDeficiency: "achromatopsia" }
);
const desktop100ContrastMore = variant(
  "desktop-zoom-100-contrast-more",
  1,
  1_440,
  900,
  { contrast: "more" }
);
const narrow = variant("narrow-default", 1, 390, 844);
const plans = createCapturePlans().filter(
  ({ id }) => !requestedStates || requestedStates.has(id)
);

if (plans.length === 0) {
  throw new Error(
    "FLUXLOOM_F4_VISUAL_STATES did not match any F4 capture states"
  );
}

await rm(OUTPUT_ROOT, { recursive: true, force: true });
await mkdir(CAPTURE_ROOT, { recursive: true });
await mkdir(CONTACT_SHEET_ROOT, { recursive: true });

const entrypointSha256 = createHash("sha256")
  .update(await readFile(path.resolve("dist", "index.html")))
  .digest("hex");
const { server, origin } = await startStaticBuildServer();
const browser = await chromium.launch({
  args: [
    "--disable-background-timer-throttling",
    "--disable-backgrounding-occluded-windows",
    "--disable-renderer-backgrounding"
  ]
});
const browserIdentity = `chromium ${browser.version()}`;
const captures: Array<Record<string, unknown>> = [];
let contactSheets: Array<Record<string, unknown>> = [];

try {
  for (const plan of plans) {
    captures.push(
      await capturePlan(
        browser,
        origin,
        plan,
        entrypointSha256
      )
    );
  }
  contactSheets = await createContactSheets(
    browser,
    captures
  );
} finally {
  await browser.close();
  await closeStaticBuildServer(server);
}

const manifest = {
  schemaVersion: 1,
  gate: "specialist-extraction-f4-visual-matrix",
  roundId: ROUND_ID,
  specification:
    "docs/production/39-five-resource-extraction-mechanic-spec.md",
  productionBuild: {
    entrypoint: "dist/index.html",
    entrypointSha256,
    contentVersion: SIMULATION_CONTENT.contentVersion,
    rulesetVersion: SIMULATION_CONTENT.rulesetVersion,
    browser: browserIdentity,
    operatingSystem: `${os.platform()} ${os.release()} ${os.arch()}`,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: true,
    machineArt: MACHINE_ART,
    extractorArt: EXTRACTOR_ART,
    specialistArt: SPECIALIST_ART,
    sourceIdentityHidden: true
  },
  coverage: {
    viewports: ["1440x900", "390x844"],
    specialistF5ExtendedMatrix: F5_MATRIX,
    worldZooms: F5_MATRIX ? [0.5, 1, 1.8] : [0.5, 1],
    accessibilityProfiles: F5_MATRIX
      ? [
          "reduced-motion",
          "achromatopsia",
          "contrast-more"
        ]
      : ["reduced-motion"],
    specialistDirections: F5_MATRIX
      ? {
          forestry: ["north", "east", "south", "west"],
          surfaceMine: ["north", "east", "south", "west"],
          deepMine: ["north", "east", "south", "west"]
        }
      : null,
    surfaceMineDirections: [
      "north",
      "east",
      "south",
      "west"
    ],
    previewStates: [
      "legal",
      "occupied",
      "wrong-resource"
    ],
    runtimeStates: ["blocked-output", "recovered"],
    secondaryCellActions: ["inspect", "demolish"],
    keyboardCursor: ["390x844", "valid-preview"],
    cards: true,
    specialistWorldOverview: true
  },
  plans: plans.map(({ fixture, ...plan }) => ({
    ...plan,
    fixture: {
      id: fixture.id,
      sha256: fixture.sha256,
      seed: fixture.seed,
      tick: fixture.tick,
      buildingCount: fixture.buildingCount,
      authority: fixture.authority
    }
  })),
  captures,
  contactSheets
};

await writeFile(
  path.join(OUTPUT_ROOT, "f4-capture-manifest.json"),
  `${JSON.stringify(manifest, null, 2)}\n`
);
await writeFile(
  path.join(OUTPUT_ROOT, "SHA256SUMS.txt"),
  `${[
    ...captures.map((capture) => ({
      file: String(capture.file),
      sha256: String(capture.sha256)
    })),
    ...contactSheets.map((sheet) => ({
      file: String(sheet.file),
      sha256: String(sheet.sha256)
    }))
  ]
    .sort((first, second) =>
      first.file.localeCompare(second.file)
    )
    .map(({ sha256, file }) => `${sha256}  ${file}`)
    .join("\n")}\n`
);

console.log(
  JSON.stringify(
    {
      gate: manifest.gate,
      roundId: ROUND_ID,
      output: OUTPUT_ROOT,
      captures: captures.length,
      contactSheets: contactSheets.length,
      entrypointSha256
    },
    null,
    2
  )
);

function createCapturePlans(): F4CapturePlan[] {
  const unlocked = createF4UnlockedFixture();
  const forestry = createF4ForestryFixture();
  const overview = createF4OverviewFixture();
  const recovery = createF4ForestryRecoveryFrames();
  const result: F4CapturePlan[] = [];

  result.push(
    plan(
      "extraction",
      overview,
      desktop050,
      { type: "none" },
      { x: 0, y: 0 }
    ),
    plan(
      "extraction",
      overview,
      narrow,
      { type: "none" },
      F4_FORESTRY_ANCHOR
    ),
    plan(
      "catalog",
      unlocked,
      desktop100,
      { type: "none" },
      { x: 0, y: 0 }
    ),
    plan(
      "catalog",
      unlocked,
      narrow,
      { type: "none" },
      { x: 0, y: 0 }
    )
  );

  for (const direction of [0, 1, 2, 3] as const) {
    const id = `surface-${directionName(direction)}`;
    const fixture = createF4SurfaceDirectionFixture(direction);
    result.push(
      plan(
        id,
        fixture,
        desktop100,
        { type: "none" },
        F4_SURFACE_ANCHOR
      ),
      plan(
        id,
        fixture,
        narrow,
        { type: "none" },
        F4_SURFACE_ANCHOR
      )
    );
  }

  result.push(
    plan(
      "preview-valid",
      unlocked,
      desktop100,
      {
        type: "preview",
        buildingId: "building.extractor.forestry",
        position: F4_FORESTRY_ANCHOR,
        expectedAllowed: true,
        expectedReason: "none"
      },
      F4_FORESTRY_ANCHOR
    ),
    plan(
      "preview-valid",
      unlocked,
      narrow,
      {
        type: "preview",
        buildingId: "building.extractor.forestry",
        position: F4_FORESTRY_ANCHOR,
        expectedAllowed: true,
        expectedReason: "none"
      },
      F4_FORESTRY_ANCHOR
    ),
    plan(
      "keyboard-cursor-valid",
      unlocked,
      narrow,
      {
        type: "keyboard-preview",
        buildingId: "building.extractor.forestry",
        hotkey: "Digit3",
        position: F4_FORESTRY_ANCHOR,
        expectedAllowed: true,
        expectedReason: "none"
      },
      F4_FORESTRY_ANCHOR
    ),
    plan(
      "preview-occupied",
      forestry,
      desktop100,
      {
        type: "preview",
        buildingId: "building.extractor.surface-mine",
        position: F4_FORESTRY_SECONDARY,
        expectedAllowed: false,
        expectedReason: "occupied"
      },
      F4_FORESTRY_SECONDARY
    ),
    plan(
      "preview-occupied",
      forestry,
      narrow,
      {
        type: "preview",
        buildingId: "building.extractor.surface-mine",
        position: F4_FORESTRY_SECONDARY,
        expectedAllowed: false,
        expectedReason: "occupied"
      },
      F4_FORESTRY_SECONDARY
    ),
    plan(
      "preview-wrong-resource",
      unlocked,
      desktop100,
      {
        type: "preview",
        buildingId: "building.extractor.surface-mine",
        position: F4_FORESTRY_ANCHOR,
        expectedAllowed: false,
        expectedReason: "extractor-wrong-resource"
      },
      F4_FORESTRY_ANCHOR
    ),
    plan(
      "preview-wrong-resource",
      unlocked,
      narrow,
      {
        type: "preview",
        buildingId: "building.extractor.surface-mine",
        position: F4_FORESTRY_ANCHOR,
        expectedAllowed: false,
        expectedReason: "extractor-wrong-resource"
      },
      F4_FORESTRY_ANCHOR
    )
  );

  const surfaceWest = createF4SurfaceDirectionFixture(3);
  result.push(
    plan(
      "inspect-secondary",
      surfaceWest,
      desktop100,
      {
        type: "inspect-secondary",
        position: F4_SURFACE_WEST_SECONDARY,
        expectedAnchor: F4_SURFACE_ANCHOR,
        expectedSourceCount: 2
      },
      F4_SURFACE_WEST_SECONDARY
    ),
    plan(
      "inspect-secondary",
      surfaceWest,
      narrow,
      {
        type: "inspect-secondary",
        position: F4_SURFACE_WEST_SECONDARY,
        expectedAnchor: F4_SURFACE_ANCHOR,
        expectedSourceCount: 2
      },
      F4_SURFACE_WEST_SECONDARY
    ),
    plan(
      "demolish-secondary",
      forestry,
      desktop100,
      {
        type: "demolish-secondary",
        position: F4_FORESTRY_SECONDARY,
        expectedAnchor: F4_FORESTRY_ANCHOR
      },
      F4_FORESTRY_SECONDARY
    ),
    plan(
      "demolish-secondary",
      forestry,
      narrow,
      {
        type: "demolish-secondary",
        position: F4_FORESTRY_SECONDARY,
        expectedAnchor: F4_FORESTRY_ANCHOR
      },
      F4_FORESTRY_SECONDARY
    ),
    plan(
      "blocked-before",
      recovery.before,
      desktop100,
      {
        type: "inspect-secondary",
        position: F4_FORESTRY_SECONDARY,
        expectedAnchor: F4_FORESTRY_ANCHOR,
        expectedSourceCount: 1,
        expectedState: "出口堵塞"
      },
      F4_FORESTRY_SECONDARY
    ),
    plan(
      "blocked-before",
      recovery.before,
      narrow,
      {
        type: "inspect-secondary",
        position: F4_FORESTRY_SECONDARY,
        expectedAnchor: F4_FORESTRY_ANCHOR,
        expectedSourceCount: 1,
        expectedState: "出口堵塞"
      },
      F4_FORESTRY_SECONDARY
    ),
    plan(
      "blocked-after",
      recovery.after,
      desktop100,
      {
        type: "inspect-secondary",
        position: F4_FORESTRY_SECONDARY,
        expectedAnchor: F4_FORESTRY_ANCHOR,
        expectedSourceCount: 1,
        expectedState: "再生中"
      },
      F4_FORESTRY_SECONDARY
    ),
    plan(
      "blocked-after",
      recovery.after,
      narrow,
      {
        type: "inspect-secondary",
        position: F4_FORESTRY_SECONDARY,
        expectedAnchor: F4_FORESTRY_ANCHOR,
        expectedSourceCount: 1,
        expectedState: "再生中"
      },
      F4_FORESTRY_SECONDARY
    )
  );

  if (F5_MATRIX) {
    result.push(
      plan(
        "extraction",
        overview,
        desktop100,
        { type: "none" },
        { x: 0, y: 0 }
      ),
      plan(
        "extraction",
        overview,
        desktop180,
        { type: "none" },
        { x: 0, y: 0 }
      ),
      plan(
        "extraction-achromatopsia",
        overview,
        desktop050Achromatopsia,
        { type: "none" },
        { x: 0, y: 0 }
      )
    );

    for (const direction of [0, 1, 2, 3] as const) {
      const directionId = directionName(direction);
      const forestryDirection =
        createF4ForestryDirectionFixture(direction);
      const deepDirection =
        createF4DeepDirectionFixture(direction);
      result.push(
        plan(
          `forestry-${directionId}`,
          forestryDirection,
          desktop100,
          { type: "none" },
          F4_FORESTRY_ANCHOR
        ),
        plan(
          `deep-${directionId}`,
          deepDirection,
          desktop100,
          { type: "none" },
          F4_DEEP_ANCHOR
        )
      );
      if (direction === 1) {
        result.push(
          plan(
            "forestry-east",
            forestryDirection,
            desktop050,
            { type: "none" },
            F4_FORESTRY_ANCHOR
          ),
          plan(
            "forestry-east",
            forestryDirection,
            desktop180,
            { type: "none" },
            F4_FORESTRY_ANCHOR
          ),
          plan(
            "forestry-east",
            forestryDirection,
            narrow,
            { type: "none" },
            F4_FORESTRY_ANCHOR
          ),
          plan(
            "deep-east",
            deepDirection,
            desktop050,
            { type: "none" },
            F4_DEEP_ANCHOR
          ),
          plan(
            "deep-east",
            deepDirection,
            desktop180,
            { type: "none" },
            F4_DEEP_ANCHOR
          ),
          plan(
            "deep-east",
            deepDirection,
            narrow,
            { type: "none" },
            F4_DEEP_ANCHOR
          )
        );
      }
    }

    const activity = createF4ForestryActivityFixtures();
    result.push(
      plan(
        "forestry-idle",
        activity.idle,
        desktop100,
        { type: "none" },
        F4_FORESTRY_ANCHOR
      ),
      plan(
        "forestry-active",
        activity.active,
        desktop100,
        { type: "none" },
        F4_FORESTRY_ANCHOR
      ),
      plan(
        "forestry-ready",
        activity.ready,
        desktop100,
        {
          type: "inspect-secondary",
          position: F4_FORESTRY_SECONDARY,
          expectedAnchor: F4_FORESTRY_ANCHOR,
          expectedSourceCount: 1,
          expectedState: "成品待输出"
        },
        F4_FORESTRY_SECONDARY
      ),
      plan(
        "forestry-active-achromatopsia",
        activity.active,
        desktop050Achromatopsia,
        { type: "none" },
        F4_FORESTRY_ANCHOR
      ),
      plan(
        "preview-wrong-resource-contrast",
        unlocked,
        desktop100ContrastMore,
        {
          type: "preview",
          buildingId: "building.extractor.surface-mine",
          position: F4_FORESTRY_ANCHOR,
          expectedAllowed: false,
          expectedReason: "extractor-wrong-resource"
        },
        F4_FORESTRY_ANCHOR
      )
    );

    const surfaceEast = createF4SurfaceDirectionFixture(1);
    result.push(
      plan(
        "surface-east",
        surfaceEast,
        desktop050,
        { type: "none" },
        F4_SURFACE_ANCHOR
      ),
      plan(
        "surface-east",
        surfaceEast,
        desktop180,
        { type: "none" },
        F4_SURFACE_ANCHOR
      )
    );
  }
  return result;
}

async function capturePlan(
  browser: Browser,
  origin: string,
  capturePlan: F4CapturePlan,
  entrypointSha256: string
): Promise<Record<string, unknown>> {
  const context = await browser.newContext({
    viewport: capturePlan.variant.viewport,
    deviceScaleFactor: capturePlan.variant.deviceScaleFactor,
    locale: "zh-CN",
    colorScheme: "dark",
    reducedMotion: "reduce",
    contrast:
      capturePlan.variant.contrast ?? "no-preference"
  });
  const page = await context.newPage();
  if (capturePlan.variant.visionDeficiency) {
    const session = await context.newCDPSession(page);
    await session.send("Emulation.setEmulatedVisionDeficiency", {
      type: capturePlan.variant.visionDeficiency
    });
  }
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });

  try {
    await page.goto(`${origin}/fixture`);
    await installVisualFixture(
      page,
      capturePlan.fixture.serialized,
      `f4-${capturePlan.id}-${capturePlan.variant.id}`
    );
    const installed = await readInstalledVisualFixture(page);
    if (installed !== capturePlan.fixture.serialized) {
      throw new Error(
        `${capturePlan.id}/${capturePlan.variant.id} fixture storage read-back failed`
      );
    }
    const focusQuery = capturePlan.inspectorFocus
      ? `&focus=${encodeURIComponent(
          `${capturePlan.inspectorFocus.x},${capturePlan.inspectorFocus.y}`
        )}`
      : "";
    await page.goto(
      `${origin}/?visual-qa=1&blind=1${focusQuery}${machineArtQuery(
        MACHINE_ART,
        EXTRACTOR_ART
      )}`
    );
    await waitForReady(page, pageErrors);
    await assertRequestedArtLoaded(page);
    const specialistArt =
      await assertRequestedSpecialistArtLoaded(page);
    await applyExactCaptureZoom(
      page,
      capturePlan.variant.worldZoom
    );
    if (capturePlan.worldFocus) {
      await centerCellInSafeWorldArea(
        page,
        capturePlan.worldFocus
      );
    }

    const actionEvidence = await applyAction(
      page,
      capturePlan.action
    );
    await assertPageHealthy(
      page,
      pageErrors,
      consoleErrors,
      capturePlan
    );
    const overflow = await readOverflowEvidence(page);
    const filename = `${capturePlan.id}--${capturePlan.variant.id}.png`;
    const absolutePath = path.join(CAPTURE_ROOT, filename);
    await page.screenshot({
      path: absolutePath,
      animations: "disabled",
      caret: "hide",
      scale: "device"
    });
    const bytes = await readFile(absolutePath);
    const actualTick = Number(
      await page
        .locator("html")
        .getAttribute("data-visual-qa-tick")
    );
    if (actualTick !== capturePlan.fixture.tick) {
      throw new Error(
        `${capturePlan.id}/${capturePlan.variant.id} loaded tick ${actualTick}, expected ${capturePlan.fixture.tick}`
      );
    }
    const record: Record<string, unknown> = {
      stateId: capturePlan.id,
      variantId: capturePlan.variant.id,
      fixtureId: capturePlan.fixture.id,
      fixtureSha256: capturePlan.fixture.sha256,
      entrypointSha256,
      file: path.relative(OUTPUT_ROOT, absolutePath),
      sha256: createHash("sha256")
        .update(bytes)
        .digest("hex"),
      tick: actualTick,
      viewport: capturePlan.variant.viewport,
      deviceScaleFactor:
        capturePlan.variant.deviceScaleFactor,
      expectedWorldZoom: capturePlan.variant.worldZoom,
      visionDeficiency:
        capturePlan.variant.visionDeficiency ?? "none",
      contrast:
        capturePlan.variant.contrast ?? "no-preference",
      reducedMotion: true,
      pageErrors,
      consoleErrors,
      overflow,
      actionEvidence,
      specialistArt,
      activeSaveSha256: createHash("sha256")
        .update(JSON.stringify(await readActiveSave(page)))
        .digest("hex"),
      ...(await readCaptureMetadata(page))
    };

    if (
      capturePlan.action.type === "demolish-secondary"
    ) {
      const demolition = capturePlan.action;
      await clickWorldCell(
        page,
        demolition.position
      );
      await expect
        .poll(async () => {
          const save = await readActiveSave(page);
          return save.buildings.some(
            ({ position }) =>
              samePosition(
                position,
                demolition.expectedAnchor
              )
          );
        })
        .toBe(false);
      record.secondaryCellDemolitionValidated = true;
    }
    return record;
  } finally {
    await context.close();
  }
}

async function applyAction(
  page: Page,
  action: F4Action
): Promise<Record<string, unknown>> {
  if (action.type === "none") {
    return readPassiveEvidence(page);
  }
  if (action.type === "preview") {
    await closeInspectorIfOpen(page);
    await page
      .locator(`[data-building-id="${action.buildingId}"]`)
      .click();
    await hoverWorldCell(page, action.position);
    const preview = page.getByRole("region", {
      name: "当前格位操作预览"
    });
    await expect(preview).toHaveAttribute(
      "data-preview-allowed",
      String(action.expectedAllowed)
    );
    await expect(preview).toHaveAttribute(
      "data-preview-reason",
      action.expectedReason
    );
    return {
      type: action.type,
      buildingId: action.buildingId,
      hoveredPosition: action.position,
      allowed: action.expectedAllowed,
      reason: action.expectedReason,
      text: (await preview.innerText()).trim()
    };
  }
  if (action.type === "keyboard-preview") {
    await closeInspectorIfOpen(page);
    const canvas = page.locator("canvas");
    await canvas.focus();
    await page.keyboard.press(action.hotkey);
    const selectedCard = page.locator(
      `[data-building-id="${action.buildingId}"]`
    );
    await expect(selectedCard).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await moveKeyboardCursorTo(page, action.position);
    const cursor = page.getByTestId("keyboard-grid-cursor");
    await expect(cursor).toBeVisible();
    await expect(cursor).toHaveAttribute(
      "data-grid-position",
      `${action.position.x},${action.position.y}`
    );
    const preview = page.getByRole("region", {
      name: "当前格位操作预览"
    });
    await expect(preview).toHaveAttribute(
      "data-preview-allowed",
      String(action.expectedAllowed)
    );
    await expect(preview).toHaveAttribute(
      "data-preview-reason",
      action.expectedReason
    );
    return {
      type: action.type,
      buildingId: action.buildingId,
      hotkey: action.hotkey,
      cursorPosition: action.position,
      inputPath: "keyboard-only",
      previewText: (await preview.innerText()).trim(),
      ...(await readKeyboardCursorEvidence(
        page,
        cursor,
        action.position
      ))
    };
  }
  if (action.type === "inspect-secondary") {
    await closeInspectorIfOpen(page);
    const inspectButton = page.getByRole("button", {
      name: "检查"
    });
    await inspectButton.scrollIntoViewIfNeeded();
    const pointerHit = await readPointerHitEvidence(
      inspectButton
    );
    let inputPath: "pointer" | "keyboard-fallback";
    if (pointerHit.targetIsControl) {
      await inspectButton.click();
      inputPath = "pointer";
    } else {
      await page.locator("canvas").focus();
      await page.keyboard.press("KeyQ");
      inputPath = "keyboard-fallback";
    }
    await clickWorldCell(page, action.position);
    const shell = page.locator(".game-shell");
    await expect(shell).toHaveAttribute(
      "data-selected-position",
      `${action.expectedAnchor.x},${action.expectedAnchor.y}`
    );
    const inspector = page.getByRole("complementary", {
      name: "建筑检查面板"
    });
    await expect(inspector).toBeVisible();
    const sources = inspector.getByRole("list", {
      name: "采集来源与独立周期"
    });
    await expect(sources.getByRole("listitem")).toHaveCount(
      action.expectedSourceCount
    );
    const buildingState = (
      (await inspector
        .locator("[data-testid='building-state']")
        .allTextContents())[0] ?? ""
    ).trim();
    if (action.expectedState) {
      await expect(
        inspector.locator("[data-testid='building-state']")
      ).toContainText(action.expectedState);
    }
    return {
      type: action.type,
      clickedSecondaryCell: action.position,
      selectedAnchor: action.expectedAnchor,
      sourceCount: action.expectedSourceCount,
      buildingState,
      inspectPointerHit: pointerHit,
      inputPath,
      inspectorText: (await inspector.innerText()).trim()
    };
  }

  await closeInspectorIfOpen(page);
  const demolishButton = page.getByRole("button", {
    name: "回收"
  });
  await demolishButton.scrollIntoViewIfNeeded();
  const pointerHit = await readPointerHitEvidence(
    demolishButton
  );
  let inputPath: "pointer" | "keyboard-fallback";
  if (pointerHit.targetIsControl) {
    await demolishButton.click();
    inputPath = "pointer";
  } else {
    await page.locator("canvas").focus();
    await page.keyboard.press("Digit4");
    inputPath = "keyboard-fallback";
  }
  await hoverWorldCell(page, action.position);
  const preview = page.getByRole("region", {
    name: "当前格位操作预览"
  });
  await expect(preview).toHaveAttribute(
    "data-preview-mode",
    "demolish"
  );
  await expect(preview).toHaveAttribute(
    "data-preview-allowed",
    "true"
  );
  await expect(preview).toContainText("林场");
  return {
    type: action.type,
    hoveredSecondaryCell: action.position,
    resolvedAnchor: action.expectedAnchor,
    demolishPointerHit: pointerHit,
    inputPath,
    text: (await preview.innerText()).trim()
  };
}

async function readPassiveEvidence(
  page: Page
): Promise<Record<string, unknown>> {
  const cards = await page
    .locator("[data-building-id]")
    .evaluateAll((elements) =>
      elements.map((element) => ({
        buildingId: element.getAttribute("data-building-id"),
        locked: element.getAttribute("data-locked"),
        ariaLabel: element.getAttribute("aria-label"),
        text: (element.textContent ?? "").trim()
      }))
    );
  const inspector = page.getByRole("complementary", {
    name: "建筑检查面板"
  });
  const inspectorVisible = await inspector
    .isVisible()
    .catch(() => false);
  return {
    type: "passive",
    cards,
    inspectorVisible,
    selectedPosition:
      (await page
        .locator(".game-shell")
        .getAttribute("data-selected-position")) ?? null,
    inspectorText: inspectorVisible
      ? (await inspector.innerText()).trim()
      : null,
    buildingState: inspectorVisible
      ? (
          (await inspector
            .locator("[data-testid='building-state']")
            .allTextContents())[0] ?? ""
        ).trim()
      : null
  };
}

async function waitForReady(
  page: Page,
  pageErrors: readonly string[]
): Promise<void> {
  try {
    await page.locator("canvas").waitFor({ state: "visible" });
    await page.waitForFunction(
      () =>
        document.documentElement.dataset.visualQaReady ===
        "true"
    );
    await page.waitForFunction(
      () =>
        document.querySelector("canvas")?.dataset.worldReady ===
        "true"
    );
  } catch (error) {
    const alerts = await page.getByRole("alert").allTextContents();
    throw new Error(
      [...pageErrors, ...alerts].join(" | ") ||
        "F4 visual capture did not become ready",
      { cause: error }
    );
  }
}

async function assertPageHealthy(
  page: Page,
  pageErrors: readonly string[],
  consoleErrors: readonly string[],
  capturePlan: F4CapturePlan
): Promise<void> {
  if (pageErrors.length > 0 || consoleErrors.length > 0) {
    throw new Error(
      `${capturePlan.id}/${capturePlan.variant.id} browser errors: ${[
        ...pageErrors,
        ...consoleErrors
      ].join(" | ")}`
    );
  }
  await expect(page.locator("canvas")).toHaveAttribute(
    "data-world-ready",
    "true"
  );
}

async function centerCellInSafeWorldArea(
  page: Page,
  position: GridPosition
): Promise<void> {
  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("F4 visual canvas is missing");
  for (let pass = 0; pass < 5; pass += 1) {
    const point = await worldCellCenter(page, position);
    const target = {
      x: box.x + box.width * 0.48,
      y: box.y + box.height * 0.48
    };
    if (
      Math.abs(point.x - target.x) <= box.width * 0.08 &&
      Math.abs(point.y - target.y) <= box.height * 0.08
    ) {
      return;
    }
    const delta = {
      x: clamp(
        target.x - point.x,
        -box.width * 0.45,
        box.width * 0.45
      ),
      y: clamp(
        target.y - point.y,
        -box.height * 0.45,
        box.height * 0.45
      )
    };
    await page.mouse.move(target.x, target.y);
    await page.mouse.down({ button: "right" });
    await page.mouse.move(
      target.x + delta.x,
      target.y + delta.y,
      { steps: 8 }
    );
    await page.mouse.up({ button: "right" });
  }
  const final = await worldCellCenter(page, position);
  if (
    final.x < box.x ||
    final.x > box.x + box.width ||
    final.y < box.y ||
    final.y > box.y + box.height
  ) {
    throw new Error(
      `Could not bring F4 cell ${position.x},${position.y} into view`
    );
  }
}

async function worldCellCenter(
  page: Page,
  position: GridPosition
): Promise<{ readonly x: number; readonly y: number }> {
  return page.locator("canvas").evaluate((element, target) => {
    const rect = element.getBoundingClientRect();
    const scaleX =
      rect.width / Number(element.dataset.screenWidth);
    const scaleY =
      rect.height / Number(element.dataset.screenHeight);
    const zoom = Number(element.dataset.worldZoom);
    const worldX = Number(element.dataset.worldX);
    const worldY = Number(element.dataset.worldY);
    return {
      x:
        rect.left +
        (target.x * 56 * zoom + worldX) * scaleX,
      y:
        rect.top +
        (target.y * 56 * zoom + worldY) * scaleY
    };
  }, position);
}

async function hoverWorldCell(
  page: Page,
  position: GridPosition
): Promise<void> {
  const point = await worldCellCenter(page, position);
  await page.mouse.move(point.x, point.y);
}

async function clickWorldCell(
  page: Page,
  position: GridPosition
): Promise<void> {
  const point = await worldCellCenter(page, position);
  await page.mouse.click(point.x, point.y);
}

async function closeInspectorIfOpen(page: Page): Promise<void> {
  const close = page.getByRole("button", {
    name: "关闭检查面板"
  });
  if (await close.isVisible().catch(() => false)) {
    await close.click();
  }
}

async function moveKeyboardCursorTo(
  page: Page,
  target: GridPosition
): Promise<void> {
  const shell = page.locator(".game-shell");
  await expect(shell).toHaveAttribute(
    "data-keyboard-cursor-position",
    /^-?\d+,-?\d+$/
  );
  const serialized = await shell.getAttribute(
    "data-keyboard-cursor-position"
  );
  const match = serialized?.match(/^(-?\d+),(-?\d+)$/);
  if (!match) {
    throw new Error(
      `Keyboard cursor did not expose a grid position: ${serialized}`
    );
  }
  const current = {
    x: Number(match[1]),
    y: Number(match[2])
  };
  const horizontalKey =
    current.x < target.x ? "ArrowRight" : "ArrowLeft";
  const verticalKey =
    current.y < target.y ? "ArrowDown" : "ArrowUp";
  for (
    let index = 0;
    index < Math.abs(target.x - current.x);
    index += 1
  ) {
    await page.keyboard.press(horizontalKey);
  }
  for (
    let index = 0;
    index < Math.abs(target.y - current.y);
    index += 1
  ) {
    await page.keyboard.press(verticalKey);
  }
  await expect(shell).toHaveAttribute(
    "data-keyboard-cursor-position",
    `${target.x},${target.y}`
  );
  const cursor = page.getByTestId("keyboard-grid-cursor");
  await expect
    .poll(async () => {
      const [worldCenter, cursorBox] = await Promise.all([
        worldCellCenter(page, target),
        cursor.boundingBox()
      ]);
      if (!cursorBox) return Number.POSITIVE_INFINITY;
      return Math.max(
        Math.abs(
          cursorBox.x + cursorBox.width / 2 - worldCenter.x
        ),
        Math.abs(
          cursorBox.y + cursorBox.height / 2 - worldCenter.y
        )
      );
    })
    .toBeLessThan(0.75);
}

async function readKeyboardCursorEvidence(
  page: Page,
  cursor: import("@playwright/test").Locator,
  position: GridPosition
): Promise<Record<string, unknown>> {
  const worldCenter = await worldCellCenter(page, position);
  const geometry = await cursor.evaluate((element) => {
    const cursorRect = element.getBoundingClientRect();
    const coordinate = element.querySelector(
      ".keyboard-grid-cursor__coordinate"
    );
    const reticle = element.querySelector(
      ".keyboard-grid-cursor__reticle"
    );
    const coordinateRect = coordinate?.getBoundingClientRect();
    const reticleRect = reticle?.getBoundingClientRect();
    const envelope = {
      left: Math.min(
        cursorRect.left,
        coordinateRect?.left ?? cursorRect.left
      ),
      top: Math.min(
        cursorRect.top,
        coordinateRect?.top ?? cursorRect.top
      ),
      right: Math.max(
        cursorRect.right,
        coordinateRect?.right ?? cursorRect.right
      ),
      bottom: Math.max(
        cursorRect.bottom,
        coordinateRect?.bottom ?? cursorRect.bottom
      )
    };
    const hudSelectors = [
      ".telemetry-panel",
      ".simulation-controls",
      ".mission-card",
      ".technology-track",
      ".building-inspector",
      ".tutorial-panel",
      ".tool-dock",
      ".placement-preview-status",
      ".hint-strip"
    ];
    const overlappingHud: string[] = [];
    for (const selector of hudSelectors) {
      for (const hud of document.querySelectorAll(selector)) {
        if (!(hud instanceof HTMLElement)) continue;
        const style = getComputedStyle(hud);
        const rect = hud.getBoundingClientRect();
        if (
          style.display === "none" ||
          style.visibility === "hidden" ||
          rect.width <= 0 ||
          rect.height <= 0
        ) {
          continue;
        }
        const overlaps =
          envelope.left < rect.right &&
          envelope.right > rect.left &&
          envelope.top < rect.bottom &&
          envelope.bottom > rect.top;
        if (overlaps) overlappingHud.push(selector);
      }
    }
    const style = getComputedStyle(element);
    const before = getComputedStyle(element, "::before");
    const after = getComputedStyle(element, "::after");
    return {
      cursorRect: {
        left: Math.round(cursorRect.left * 100) / 100,
        top: Math.round(cursorRect.top * 100) / 100,
        width: Math.round(cursorRect.width * 100) / 100,
        height: Math.round(cursorRect.height * 100) / 100,
        right: Math.round(cursorRect.right * 100) / 100,
        bottom: Math.round(cursorRect.bottom * 100) / 100
      },
      coordinateRect: coordinateRect
        ? {
            left:
              Math.round(coordinateRect.left * 100) / 100,
            top: Math.round(coordinateRect.top * 100) / 100,
            width:
              Math.round(coordinateRect.width * 100) / 100,
            height:
              Math.round(coordinateRect.height * 100) / 100,
            right:
              Math.round(coordinateRect.right * 100) / 100,
            bottom:
              Math.round(coordinateRect.bottom * 100) / 100
          }
        : null,
      reticleRect: reticleRect
        ? {
            left: Math.round(reticleRect.left * 100) / 100,
            top: Math.round(reticleRect.top * 100) / 100,
            width: Math.round(reticleRect.width * 100) / 100,
            height:
              Math.round(reticleRect.height * 100) / 100,
            right: Math.round(reticleRect.right * 100) / 100,
            bottom:
              Math.round(reticleRect.bottom * 100) / 100
          }
        : null,
      coordinateText: coordinate?.textContent?.trim() ?? null,
      pointerEvents: style.pointerEvents,
      crosshair: {
        horizontalWidth: before.width,
        horizontalHeight: before.height,
        verticalWidth: after.width,
        verticalHeight: after.height
      },
      overlappingHud: [...new Set(overlappingHud)]
    };
  });
  const cursorRect = geometry.cursorRect as {
    readonly left: number;
    readonly top: number;
    readonly width: number;
    readonly height: number;
  };
  const cursorCenter = {
    x: cursorRect.left + cursorRect.width / 2,
    y: cursorRect.top + cursorRect.height / 2
  };
  return {
    keyboardCursor: geometry,
    worldCellCenter: worldCenter,
    cursorAlignmentDeltaPx: {
      x:
        Math.round(
          Math.abs(cursorCenter.x - worldCenter.x) * 100
        ) / 100,
      y:
        Math.round(
          Math.abs(cursorCenter.y - worldCenter.y) * 100
        ) / 100
    }
  };
}

async function readPointerHitEvidence(
  locator: import("@playwright/test").Locator
): Promise<{
  readonly center: {
    readonly x: number;
    readonly y: number;
  };
  readonly targetTag: string | null;
  readonly targetClass: string | null;
  readonly targetText: string | null;
  readonly targetIsControl: boolean;
}> {
  return locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const hit = document.elementFromPoint(x, y);
    return {
      center: {
        x: Math.round(x * 100) / 100,
        y: Math.round(y * 100) / 100
      },
      targetTag: hit?.tagName.toLowerCase() ?? null,
      targetClass:
        hit instanceof HTMLElement ? hit.className : null,
      targetText:
        hit instanceof HTMLElement
          ? (hit.textContent ?? "").trim().slice(0, 80)
          : null,
      targetIsControl:
        hit === element || Boolean(hit && element.contains(hit))
    };
  });
}

async function readOverflowEvidence(
  page: Page
): Promise<Record<string, unknown>> {
  return page.evaluate(() => {
    const selectors = [
      ".telemetry-panel",
      ".simulation-controls",
      ".mission-card",
      ".technology-track",
      ".building-inspector",
      ".tutorial-panel",
      ".tool-dock",
      ".placement-preview-status",
      ".hint-strip"
    ];
    const offenders: Array<{
      selector: string;
      left: number;
      right: number;
      width: number;
    }> = [];
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (!(element instanceof HTMLElement)) continue;
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      if (
        style.display === "none" ||
        style.visibility === "hidden" ||
        rect.width <= 0
      ) {
        continue;
      }
      if (
        rect.left < -1 ||
        rect.right > window.innerWidth + 1
      ) {
        offenders.push({
          selector,
          left: Math.round(rect.left * 100) / 100,
          right: Math.round(rect.right * 100) / 100,
          width: Math.round(rect.width * 100) / 100
        });
      }
    }
    return {
      innerWidth: window.innerWidth,
      innerHeight: window.innerHeight,
      documentScrollWidth:
        document.documentElement.scrollWidth,
      documentScrollHeight:
        document.documentElement.scrollHeight,
      bodyScrollWidth: document.body.scrollWidth,
      horizontalPageOverflow:
        document.documentElement.scrollWidth >
          window.innerWidth + 1 ||
        document.body.scrollWidth > window.innerWidth + 1,
      visiblePanelOffenders: offenders
    };
  });
}

async function readActiveSave(page: Page): Promise<SaveGame> {
  const serialized = await page.evaluate(async () => {
    const open = indexedDB.open("fluxloom", 1);
    const database = await new Promise<IDBDatabase>(
      (resolve, reject) => {
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      }
    );
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readonly"
      );
      const metadataRequest = transaction
        .objectStore("save-metadata")
        .get("active-slot-id");
      const metadata = await new Promise<{
        readonly value: string;
      }>((resolve, reject) => {
        metadataRequest.onsuccess = () =>
          resolve(metadataRequest.result);
        metadataRequest.onerror = () =>
          reject(metadataRequest.error);
      });
      const slotRequest = transaction
        .objectStore("save-slots")
        .get(metadata.value);
      const slot = await new Promise<{
        readonly canonical: string | null;
      }>((resolve, reject) => {
        slotRequest.onsuccess = () =>
          resolve(slotRequest.result);
        slotRequest.onerror = () =>
          reject(slotRequest.error);
      });
      if (!slot.canonical) {
        throw new Error("Active F4 visual save is empty");
      }
      return slot.canonical;
    } finally {
      database.close();
    }
  });
  return JSON.parse(serialized) as SaveGame;
}

async function createContactSheets(
  browser: Browser,
  captureRecords: readonly Record<string, unknown>[]
): Promise<Array<Record<string, unknown>>> {
  const result: Array<Record<string, unknown>> = [];
  for (const group of [
    {
      id: "desktop",
      variants: new Set([
        "desktop-zoom-050",
        "desktop-zoom-100",
        "desktop-zoom-180"
      ]),
      columns: 2,
      cardWidth: 860
    },
    {
      id: "accessibility",
      variants: new Set([
        "desktop-zoom-050-achromatopsia",
        "desktop-zoom-100-contrast-more"
      ]),
      columns: 2,
      cardWidth: 860
    },
    {
      id: "narrow",
      variants: new Set(["narrow-default"]),
      columns: 4,
      cardWidth: 390
    }
  ]) {
    const records = captureRecords.filter((record) =>
      group.variants.has(String(record.variantId))
    );
    if (records.length === 0) continue;
    const context = await browser.newContext({
      viewport: {
        width:
          group.columns * group.cardWidth +
          (group.columns + 1) * 18,
        height: 900
      },
      deviceScaleFactor: 1
    });
    const page = await context.newPage();
    try {
      const cards = await Promise.all(
        records.map(async (record, index) => {
          const bytes = await readFile(
            path.join(
              OUTPUT_ROOT,
              String(record.file)
            )
          );
          return `<article><header><strong>${String(
            index + 1
          ).padStart(2, "0")}</strong><span>${escapeHtml(
            String(record.stateId)
          )}</span><small>${escapeHtml(
            String(record.variantId)
          )}</small></header><img alt="" src="data:image/png;base64,${bytes.toString(
            "base64"
          )}"></article>`;
        })
      );
      await page.setContent(`<!doctype html>
        <html><head><style>
        *{box-sizing:border-box}html,body{margin:0;background:#090d12;color:#f2e4d3;font:14px system-ui,sans-serif}
        main{display:grid;grid-template-columns:repeat(${group.columns},${group.cardWidth}px);gap:18px;padding:18px}
        article{overflow:hidden;border:1px solid #415063;border-radius:10px;background:#111923;box-shadow:0 12px 30px #0008}
        header{height:42px;display:flex;align-items:center;gap:10px;padding:0 12px;border-bottom:1px solid #344151;background:#16212d}
        header strong{color:#f4d778}header span{font-weight:700}header small{margin-left:auto;color:#9fb0bf}
        img{display:block;width:100%;height:auto;background:#05080c}
        </style></head><body><main>${cards.join(
          ""
        )}</main></body></html>`);
      await page.waitForFunction(() =>
        [...document.images].every(
          (image) => image.complete && image.naturalWidth > 0
        )
      );
      const absolutePath = path.join(
        CONTACT_SHEET_ROOT,
        `${group.id}.png`
      );
      await page.screenshot({
        path: absolutePath,
        fullPage: true,
        animations: "disabled"
      });
      const bytes = await readFile(absolutePath);
      result.push({
        id: group.id,
        file: path.relative(OUTPUT_ROOT, absolutePath),
        sha256: createHash("sha256")
          .update(bytes)
          .digest("hex"),
        captures: records.length,
        columns: group.columns
      });
    } finally {
      await context.close();
    }
  }
  return result;
}

function plan(
  id: string,
  fixture: SpecialistF4Fixture,
  captureVariant: F4CaptureVariant,
  action: F4Action,
  worldFocus: GridPosition | null,
  inspectorFocus: GridPosition | null = null
): F4CapturePlan {
  return {
    id,
    fixture,
    variant: captureVariant,
    action,
    worldFocus,
    inspectorFocus
  };
}

function variant(
  id: F4CaptureVariant["id"],
  worldZoom: number,
  width: number,
  height: number,
  accessibility: Pick<
    F4CaptureVariant,
    "visionDeficiency" | "contrast"
  > = {}
): F4CaptureVariant {
  return {
    id,
    viewport: { width, height },
    deviceScaleFactor: 2,
    worldZoom,
    ...accessibility
  };
}

function parseRequestedStates(
  raw: string | undefined
): ReadonlySet<string> | null {
  if (!raw?.trim()) return null;
  return new Set(
    raw
      .split(",")
      .map((value) => value.trim())
      .filter(Boolean)
  );
}

function directionName(direction: Direction): string {
  if (direction === 0) return "north";
  if (direction === 1) return "east";
  if (direction === 2) return "south";
  return "west";
}

function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
