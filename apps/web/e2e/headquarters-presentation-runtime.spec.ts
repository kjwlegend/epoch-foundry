import { expect, test, type Page } from "@playwright/test";
import {
  FIRESEED_CURRENT_TECHNOLOGY_IDS,
  MVP_SIMULATION_ACHIEVEMENT_OPTIONS,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_SIMULATION_TECHNOLOGY_OPTIONS
} from "@fluxloom/content";
import {
  Simulation,
  createSaveGameV12,
  createTechnologyResearchState,
  createTechnologyResearchTimingState,
  encodeSaveGameV12
} from "@fluxloom/sim";

const PROLOGUE_MARKER_KEY =
  "epoch-foundry.presentation.loading-prologue.v1";

test.use({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });

test("real loader keeps Fireseed exact and Frontier fail-closed", async ({
  page
}, testInfo) => {
  test.setTimeout(60_000);
  const consoleProblems: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleProblems.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({
      version: 1,
      familyId: "v5-loading-prologue-severance-comic-v1",
      completed: true
    }));
  }, PROLOGUE_MARKER_KEY);
  await page.goto(
    `${process.env.HQ_RUNTIME_BASE_URL ?? ""}/play?intent=new`
  );

  const world = page.locator("canvas[data-world-ready]");
  await expect(world).toHaveAttribute("data-world-ready", "true", {
    timeout: 60_000
  });
  await expect(world).toHaveAttribute("data-headquarters-era-id", "era.fireseed");
  await expect(world).toHaveAttribute("data-headquarters-visual-status", "exact");
  await expect(world).toHaveAttribute("data-headquarters-visual-diagnostic", "none");
  await expect(world).toHaveAttribute(
    "data-headquarters-visual-asset-id",
    "asset.building.facility.research-core"
  );
  await expect(world).toHaveAttribute("data-headquarters-visual-footprint", "3x3");
  await expect(world).toHaveAttribute("data-headquarters-visual-logical-size", "168x168");
  await expect(world).toHaveAttribute("data-headquarters-visual-anchor", "0.5,0.5");

  await expect.poll(async () => (await readActiveSaveV12(page))?.schemaVersion)
    .toBe(12);
  const freshSave = await readActiveSaveV12(page);
  expect(freshSave).toMatchObject({
    schemaVersion: 12,
    activeEraId: "era.fireseed"
  });
  expect(JSON.stringify(freshSave)).not.toContain("assetId");
  expect(JSON.stringify(freshSave)).not.toContain("presentation");

  await page.goto(`${new URL(page.url()).origin}/play?intent=continue`);
  await expect(world).toHaveAttribute("data-world-ready", "true", {
    timeout: 60_000
  });
  await expect(world).toHaveAttribute("data-headquarters-era-id", "era.fireseed");
  await expect(world).toHaveAttribute("data-headquarters-visual-status", "exact");
  await expect(world).toHaveAttribute(
    "data-headquarters-visual-asset-id",
    "asset.building.facility.research-core"
  );

  const probe = await page.evaluate(async () => {
    const visualsModule = await import(
      "/src/presentation/renderer/v5-current-player-visuals.ts"
    );
    const resolverModule = await import(
      "/src/presentation/renderer/headquarters-era-visual.ts"
    );
    const assets = await visualsModule.loadCurrentPlayerVisualAssets();
    const project = (resolution: ReturnType<
      typeof resolverModule.resolveHeadquartersEraVisual
    >) => ({
      requestedEraId: resolution.requestedEraId,
      resolvedEraId: resolution.resolvedEraId,
      exactMatch: resolution.exactMatch,
      diagnostic: resolution.diagnostic,
      assetId: resolution.visual?.assetId ?? null,
      footprint: resolution.visual?.footprint ?? null,
      logicalSize: resolution.visual?.body.logicalSize ?? null,
      anchor: resolution.visual?.body.anchor ?? null
    });
    return {
      boundEraIds: [...assets.headquartersByEraId.keys()],
      before: project(resolverModule.resolveHeadquartersEraVisual(
        "era.fireseed",
        assets.headquartersByEraId
      )),
      after: project(resolverModule.resolveHeadquartersEraVisual(
        "era.frontier",
        assets.headquartersByEraId
      ))
    };
  });

  expect(probe).toEqual({
    boundEraIds: ["era.fireseed"],
    before: {
      requestedEraId: "era.fireseed",
      resolvedEraId: "era.fireseed",
      exactMatch: true,
      diagnostic: null,
      assetId: "asset.building.facility.research-core",
      footprint: [3, 3],
      logicalSize: [168, 168],
      anchor: [0.5, 0.5]
    },
    after: {
      requestedEraId: "era.frontier",
      resolvedEraId: null,
      exactMatch: false,
      diagnostic: "headquarters-frame-not-published-for-era",
      assetId: null,
      footprint: null,
      logicalSize: null,
      anchor: null
    }
  });
  expect(consoleProblems).toEqual([]);
  expect(pageErrors).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("fireseed-hq-contract-1920x1080.png"),
    fullPage: true
  });
});

test("real Fireseed to Frontier command removes HQ art without freezing the world", async ({
  page
}, testInfo) => {
  test.setTimeout(60_000);
  const consoleProblems: string[] = [];
  const pageErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") consoleProblems.push(message.text());
  });
  page.on("pageerror", (error) => pageErrors.push(error.message));
  const readyFireseed = createFrontierReadySaveV12();
  const baseUrl = process.env.HQ_RUNTIME_BASE_URL ?? "";
  await page.goto(`${baseUrl}/`);
  await page.evaluate(async ({ markerKey, serialized }) => {
    localStorage.setItem(markerKey, JSON.stringify({
      version: 1,
      familyId: "v5-loading-prologue-severance-comic-v1",
      completed: true
    }));
    localStorage.setItem("epoch-foundry.save.storage-generation", "2");
    const repositoryModule = await import(
      "/src/application/session/indexed-db-save-repository.ts"
    );
    const repository = await repositoryModule.IndexedDbSaveRepository.create(
      indexedDB,
      null
    );
    try {
      await repository.writeActive(serialized);
    } finally {
      repository.close();
    }
  }, { markerKey: PROLOGUE_MARKER_KEY, serialized: readyFireseed });

  await page.goto(`${baseUrl}/play?intent=continue`);
  const world = page.locator("canvas[data-world-ready]");
  const civilization = page.getByTestId("v5-civilization-hud");
  const solarCalendar = page.getByTestId("solar-calendar-hud");
  await expect(world).toHaveAttribute("data-world-ready", "true", {
    timeout: 60_000
  });
  await expect(world).toHaveAttribute("data-headquarters-era-id", "era.fireseed");
  await expect(world).toHaveAttribute("data-headquarters-visual-status", "exact");
  const loadedReadySave = await readActiveSaveV12(page);
  expect(loadedReadySave).toMatchObject({
    schemaVersion: 12,
    activeEraId: "era.fireseed",
    readyEraId: "era.frontier"
  });
  expect(loadedReadySave?.completedTechnologyIds).toEqual(
    expect.arrayContaining(FIRESEED_CURRENT_TECHNOLOGY_IDS)
  );
  expect(loadedReadySave?.completedTechnologyIds).toHaveLength(
    FIRESEED_CURRENT_TECHNOLOGY_IDS.length
  );

  await page.getByRole("button", {
    name: "前往科技树",
    exact: true
  }).click();
  const authorizeTransition = page.getByRole("button", {
    name: "确认时代跃迁",
    exact: true
  });
  await expect(authorizeTransition).toBeEnabled();
  const solarTickBeforeTransition = Number(
    await solarCalendar.getAttribute("data-solar-tick")
  );
  await authorizeTransition.click();
  await expect(civilization).toHaveAttribute(
    "data-active-era-id",
    "era.frontier"
  );
  await expect(world).toHaveAttribute("data-world-ready", "true");
  await expect(world).toHaveAttribute("data-headquarters-era-id", "era.frontier");
  await expect(world).toHaveAttribute("data-headquarters-visual-status", "unavailable");
  await expect(world).toHaveAttribute(
    "data-headquarters-visual-diagnostic",
    "headquarters-frame-not-published-for-era"
  );
  await expect(world).toHaveAttribute("data-headquarters-visual-asset-id", "unavailable");
  await expect(world).toHaveAttribute("data-headquarters-visual-footprint", "unavailable");
  await expect(world).toHaveAttribute("data-headquarters-visual-logical-size", "unavailable");
  await expect(world).toHaveAttribute("data-headquarters-visual-anchor", "unavailable");
  await expect.poll(async () => Number(
    await solarCalendar.getAttribute("data-solar-tick")
  )).toBeGreaterThan(solarTickBeforeTransition);
  expect(consoleProblems).toEqual([]);
  expect(pageErrors).toEqual([]);
  await page.screenshot({
    path: testInfo.outputPath("frontier-hq-unavailable-1920x1080.png"),
    fullPage: true
  });
});

function createFrontierReadySaveV12(): string {
  const simulation = new Simulation(
    20_260_824,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS,
    MVP_SIMULATION_ACHIEVEMENT_OPTIONS
  );
  const initial = simulation.toSaveGameV12();
  if (!initial) throw new Error("Production simulation did not expose Save V12");
  const {
    schemaVersion: _schemaVersion,
    technologyCatalogVersion: _technologyCatalogVersion,
    technologyResearch: _technologyResearch,
    technologyResearchTiming: _technologyResearchTiming,
    achievementCatalogVersion: _achievementCatalogVersion,
    achievementState,
    headquartersStockpile,
    ...saveV8Fields
  } = initial;
  const technologyResearch = createTechnologyResearchState(
    MVP_SIMULATION_TECHNOLOGY_OPTIONS.catalog,
    { completedTechnologyIds: FIRESEED_CURRENT_TECHNOLOGY_IDS }
  );
  const technologyResearchTiming = createTechnologyResearchTimingState(
    MVP_SIMULATION_TECHNOLOGY_OPTIONS.catalog,
    technologyResearch
  );
  const save = createSaveGameV12(
    {
      ...saveV8Fields,
      schemaVersion: 8,
      completedTechnologyIds: FIRESEED_CURRENT_TECHNOLOGY_IDS,
      readyEraId: "era.frontier"
    },
    technologyResearch,
    technologyResearchTiming,
    achievementState,
    headquartersStockpile,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition.definition,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS.catalog,
    MVP_SIMULATION_ACHIEVEMENT_OPTIONS.catalog
  );
  return encodeSaveGameV12(
    save,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS.composition.definition,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_TECHNOLOGY_OPTIONS.catalog,
    MVP_SIMULATION_ACHIEVEMENT_OPTIONS.catalog
  );
}

async function readActiveSaveV12(
  page: Page
): Promise<Record<string, unknown> | null> {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open("epoch-foundry-save-g2");
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      const transaction = database.transaction(
        ["save-slots", "save-metadata"],
        "readonly"
      );
      const metadata = await new Promise<{ value: string } | undefined>(
        (resolve, reject) => {
          const request = transaction
            .objectStore("save-metadata")
            .get("active-slot-id");
          request.onsuccess = () => resolve(
            request.result as { value: string } | undefined
          );
          request.onerror = () => reject(request.error);
        }
      );
      if (!metadata) return null;
      const slot = await new Promise<{ canonical: string | null } | undefined>(
        (resolve, reject) => {
          const request = transaction
            .objectStore("save-slots")
            .get(metadata.value);
          request.onsuccess = () => resolve(
            request.result as { canonical: string | null } | undefined
          );
          request.onerror = () => reject(request.error);
        }
      );
      return slot?.canonical
        ? JSON.parse(slot.canonical) as Record<string, unknown>
        : null;
    } finally {
      database.close();
    }
  });
}
