import type {
  BuildingSnapshot,
  CivilizationSnapshot,
  Direction
} from "@fluxloom/sim";
import { Sprite, Texture } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
  buildingIdentityAngle,
  buildingIdentityVisualScale,
  V5RuntimeVisualLayer
} from "../src/presentation/renderer/v5-runtime-visual-layer";
import type {
  V5RuntimeVisualAsset,
  V5RuntimeVisualAssetSet
} from "../src/presentation/renderer/v5-runtime-visual-manifest";
import { v5VisualAssetKey } from "../src/presentation/renderer/v5-runtime-visual-manifest";
import type { V5ConveyorRuntimeAssetSet } from "../src/presentation/renderer/v5-conveyor-runtime-manifest";
import type {
  CurrentBuildingIdentityVisual,
  CurrentPlayerVisualAssets
} from "../src/presentation/renderer/v5-current-player-visuals";
import { CONTENT_CATALOG } from "@fluxloom/content";

const OUTPOST_POSITION = { x: 12, y: 8 } as const;

describe("V5 runtime outpost identity visual", () => {
  it("anchors ground, resource, building and headquarters sprites to grid origins", () => {
    const layer = testLayer();

    layer.drawGround(
      { minX: 1, maxX: 1, minY: 2, maxY: 2 },
      0,
      [],
      new Map()
    );
    expect(
      layer.groundContainer.children.some(
        ({ position }) => position.x === 56 && position.y === 112
      )
    ).toBe(true);

    layer.drawStructures(
      [processor({ x: 4, y: 5 }, 2)],
      "era.fireseed",
      [{
        resourceNodeId: "resource-node.forest",
        position: { x: 2, y: 3 }
      }],
      new Map()
    );

    expect(childrenAt(layer.identityContainer, { x: 2, y: 3 })).toHaveLength(1);
    expect(childrenAt(layer.identityContainer, { x: 4, y: 5 })).toHaveLength(1);
    expect(childrenAt(layer.emissiveContainer, { x: 4, y: 5 })).toHaveLength(1);
    expect(childrenAt(layer.identityContainer, { x: 0, y: 0 })).toHaveLength(1);
    expect(childrenAt(layer.emissiveContainer, { x: 0, y: 0 })).toHaveLength(1);
    const processorIdentity = childrenAt(layer.identityContainer, { x: 4, y: 5 })[0];
    expect(processorIdentity).toBeInstanceOf(Sprite);
    expect((processorIdentity as Sprite).angle).toBe(180);
  });

  it("draws only an authoritative completed outpost body", () => {
    const layer = testLayer();

    layer.drawStructures(
      [],
      "era.fireseed",
      [],
      new Map(),
      civilizationSnapshot("settlement-stage.outpost", true)
    );

    expect(layer.identityContainer.children).toHaveLength(2);
    expect(layer.shadowContainer.children).toHaveLength(2);
    expect(layer.emissiveContainer.children).toHaveLength(2);
    expect(childrenAt(layer.identityContainer, OUTPOST_POSITION)).toHaveLength(1);
    expect(childrenAt(layer.emissiveContainer, OUTPOST_POSITION)).toHaveLength(1);
  });

  it("selects the exact published Fireseed headquarters identity", () => {
    const layer = testLayer();

    layer.drawStructures([], "era.fireseed", [], new Map());

    const body = layer.identityContainer.children.find(
      (child) => child.label === "v5-building-building.hub-era.fireseed-body"
    );
    const shadow = layer.shadowContainer.children.find(
      (child) =>
        child.label === "v5-building-building.hub-era.fireseed-contact-shadow"
    );
    expect(body).toBeInstanceOf(Sprite);
    expect(shadow).toBeInstanceOf(Sprite);
    expect((body as Sprite).width).toBe(168);
    expect((body as Sprite).height).toBe(168);
    expect(layer.emissiveContainer.children).toHaveLength(1);
  });

  it("fails closed when the active era headquarters pair is unpublished", () => {
    const visuals = testCurrentPlayerVisuals();
    const fireseed = visuals.buildingsById.get("building.hub")!;
    const layer = testLayer(null, testAssetSet(), {
      ...visuals,
      headquartersByEraId: new Map([["era.fireseed", fireseed]])
    });

    expect(() => layer.drawStructures([], "era.frontier", [], new Map()))
      .not.toThrow();
    expect(childrenAt(layer.identityContainer, { x: 0, y: 0 }))
      .toHaveLength(0);
    expect(layer.headquartersVisualStatus()).toMatchObject({
      requestedEraId: "era.frontier",
      resolvedEraId: null,
      visual: null,
      exactMatch: false,
      diagnostic: "headquarters-frame-not-published-for-era"
    });
  });

  it("does not turn dormant or unestablished settlement state into identity art", () => {
    const layer = testLayer();

    layer.drawStructures(
      [],
      "era.fireseed",
      [],
      new Map(),
      civilizationSnapshot("settlement-stage.dormant", false)
    );

    expect(layer.identityContainer.children).toHaveLength(1);
    expect(layer.shadowContainer.children).toHaveLength(1);
    expect(layer.emissiveContainer.children).toHaveLength(1);
    expect(childrenAt(layer.identityContainer, OUTPOST_POSITION)).toHaveLength(0);
    expect(childrenAt(layer.shadowContainer, OUTPOST_POSITION)).toHaveLength(0);
    expect(
      layer.needsCivilizationVisualRedraw(
        civilizationSnapshot("settlement-stage.outpost", true)
      )
    ).toBe(true);
  });

  it("keeps ordinary built belt topology free of persistent dirt-route underlays", () => {
    const layer = testLayer();
    const topology = new Map([
      ["1,1", beltSegment({ x: 1, y: 1 }, "merge")],
      ["1,0", beltSegment({ x: 1, y: 0 }, "straight")],
      ["2,1", beltSegment({ x: 2, y: 1 }, "straight")],
      ["4,1", beltSegment({ x: 4, y: 1 }, "opposed")],
      ["3,1", beltSegment({ x: 3, y: 1 }, "straight")]
    ]);

    expect(() => layer.drawGround(
      { minX: 0, maxX: 5, minY: 0, maxY: 2 },
      0,
      [],
      topology
    )).not.toThrow();
    expect(layer.routeContainer.children).toHaveLength(0);
  });

  it("keeps the authored forest path while leaving occupied belt cells clear", () => {
    const layer = testLayer();

    layer.drawGround(
      { minX: 0, maxX: 3, minY: 0, maxY: 0 },
      0,
      [{ resourceNodeId: "resource-node.forest", position: { x: 3, y: 0 } }],
      new Map([
        ["1,0", beltSegment({ x: 1, y: 0 }, "straight")]
      ])
    );

    expect(layer.routeContainer.children).toHaveLength(3);
    expect(
      layer.routeContainer.children.some(
        ({ position }) => position.x === 56 && position.y === 0
      )
    ).toBe(false);
  });

  it("fills each directed belt body to the cell boundary and halves resource bodies", () => {
    const layer = testLayer(testConveyorAssetSet());
    const topology = new Map([
      ["1,1", beltSegment({ x: 1, y: 1 }, "straight")],
      ["2,1", beltSegment({ x: 2, y: 1 }, "corner")],
      ["3,1", beltSegment({ x: 3, y: 1 }, "merge")],
      ["4,1", beltSegment({ x: 4, y: 1 }, "opposed")]
    ]);
    layer.drawStructures(
      [
        beltBuilding({ x: 1, y: 1 }),
        beltBuilding({ x: 2, y: 1 }),
        beltBuilding({ x: 3, y: 1 }),
        beltBuilding({ x: 4, y: 1 })
      ],
      "era.fireseed",
      [{ resourceNodeId: "resource-node.forest", position: { x: 0, y: 1 } }],
      topology
    );

    const beltSprites = layer.identityContainer.children.filter(
      (child): child is Sprite => child instanceof Sprite &&
        child.position.x >= 56 && child.position.x <= 224
    );
    expect(beltSprites).toHaveLength(4);
    expect(layer.shadowContainer.children).toHaveLength(2);
    expect(
      beltSprites.every((sprite) =>
        sprite.width === 56 && sprite.height === 56
      )
    ).toBe(true);
    for (let index = 1; index < beltSprites.length; index += 1) {
      const left = beltSprites[index - 1]!;
      const right = beltSprites[index]!;
      expect(left.position.x + left.width / 2).toBe(
        right.position.x - right.width / 2
      );
    }
    const resourceWrapper = layer.identityContainer.children.find(
      (child) => child.label === "v5-resource-node-forest-body"
    );
    expect(resourceWrapper?.children).toHaveLength(1);
    expect(
      resourceWrapper?.children.some(({ label }) =>
        label?.startsWith("v5-resource-symbol-")
      )
    ).toBe(false);
    const resourceBody = resourceWrapper?.children[0];
    expect(resourceBody).toBeInstanceOf(Sprite);
    expect(resourceBody?.width).toBeCloseTo(112 * 0.57);
  });

  it("keeps both splitter identity families fixed-zero while direction remains functional", () => {
    expect(buildingIdentityAngle({
      buildingId: "building.logistics.three-phase-splitter",
      direction: 2
    })).toBe(0);
    expect(buildingIdentityAngle({
      buildingId: "building.logistics.four-phase-splitter",
      direction: 3
    })).toBe(0);
    expect(buildingIdentityAngle({
      buildingId: "building.processor.material-converter",
      direction: 3
    })).toBe(270);
  });

  it("uses the final authored 64px lighting identity canvas without a second clamp", () => {
    expect(buildingIdentityVisualScale(
      "building.fireseed.torch", [64, 64]
    )).toBe(1);
    expect(buildingIdentityVisualScale(
      "building.fireseed.campfire", [64, 64]
    )).toBe(1);
    expect(buildingIdentityVisualScale(
      "building.processor.material-converter", [112, 112]
    )).toBe(1);
  });

  it("draws a directional identity ghost for every non-belt building placement", () => {
    const layer = testLayer();
    const spatial = {
      anchor: { x: 7, y: 8 },
      footprint: [{ x: 7, y: 8 }],
      sourcePositions: [],
      portTargets: [],
      outputTarget: null,
      conflictPosition: null
    } as const;

    layer.drawBuildingPlacementPreview({
      mode: "place",
      allowed: true,
      reason: null,
      buildingId: "building.processor.material-converter",
      runtimeKind: "tuner",
      spatial
    }, 1);

    expect(layer.placementPreviewContainer.children).toHaveLength(2);
    const allowedBody = layer.placementPreviewContainer.children[1];
    expect(allowedBody).toBeInstanceOf(Sprite);
    expect(allowedBody?.label).toBe(
      "v5-building-building.processor.material-converter-preview-body"
    );
    expect(allowedBody?.position.x).toBe(7 * 56);
    expect(allowedBody?.position.y).toBe(8 * 56);
    expect((allowedBody as Sprite).angle).toBe(90);
    expect((allowedBody as Sprite).alpha).toBe(0.58);
    expect((allowedBody as Sprite).tint).toBe(0xff_ff_ff);

    layer.drawBuildingPlacementPreview({
      mode: "place",
      allowed: false,
      reason: "occupied",
      buildingId: "building.processor.material-converter",
      runtimeKind: "tuner",
      spatial
    }, 3);

    expect(layer.placementPreviewContainer.children).toHaveLength(2);
    const rejectedBody = layer.placementPreviewContainer.children[1] as Sprite;
    expect(rejectedBody.angle).toBe(270);
    expect(rejectedBody.alpha).toBe(0.38);
    expect(rejectedBody.tint).toBe(0xff_7a_66);

    layer.drawBuildingPlacementPreview({
      mode: "place",
      allowed: false,
      reason: "occupied",
      buildingId: "building.belt",
      runtimeKind: "belt",
      spatial
    }, 0);
    expect(layer.placementPreviewContainer.children).toHaveLength(0);
  });
});

function testLayer(
  conveyorAssets: V5ConveyorRuntimeAssetSet | null = null,
  assetSet: V5RuntimeVisualAssetSet = testAssetSet(),
  currentPlayerVisuals: CurrentPlayerVisualAssets = testCurrentPlayerVisuals()
): V5RuntimeVisualLayer {
  return new V5RuntimeVisualLayer(
    assetSet,
    conveyorAssets,
    {
      assetsByConnectionMask: new Map(),
      assetsByStableId: new Map(),
      resolve: () => null
    },
    currentPlayerVisuals,
    CONTENT_CATALOG
  );
}

function testCurrentPlayerVisuals(): CurrentPlayerVisualAssets {
  const visual = {
    assetId: "asset.world.resource-node.forest",
    resourceNodeId: "resource-node.forest" as const,
    body: {
      texture: Texture.WHITE,
      logicalSize: [112, 112] as const,
      anchor: [0.5, 0.5] as const
    },
    contactShadow: {
      texture: Texture.WHITE,
      logicalSize: [112, 112] as const,
      anchor: [0.5, 0.5] as const
    }
  };
  const fireseedHeadquarters = testBuildingVisual(
    "building.hub",
    "asset.building.facility.research-core",
    [3, 3]
  );
  return {
    density: 1,
    registryId: "v5-current-player-visuals-v1",
    resourceNodes: new Map([["resource-node.forest", visual]]),
    nodeIconsByResourceNodeId: new Map(),
    smallIconsByAssetId: new Map(),
    smallIconsByItemId: new Map(),
    worldItemsByItemId: new Map(),
    buildingCompactIconsByBuildingId: new Map(),
    buildingsById: new Map([
      ["building.processor.material-converter", testBuildingVisual(
        "building.processor.material-converter",
        "asset.building.processor.material-converter",
        [1, 1]
      )],
      ["building.hub", fireseedHeadquarters],
      ["settlement.mvp.outpost-01", testBuildingVisual(
        "settlement.mvp.outpost-01",
        "asset.settlement.mvp.outpost-01",
        [1, 1]
      )]
    ]),
    headquartersByEraId: new Map<`era.${string}`, CurrentBuildingIdentityVisual>([
      ["era.fireseed", fireseedHeadquarters]
    ])
  };
}

function testBuildingVisual(
  buildingId: string,
  assetId: string,
  footprint: readonly [number, number]
) {
  const frame = {
    texture: Texture.WHITE,
    logicalSize: [footprint[0] * 56, footprint[1] * 56] as const,
    anchor: [0.5, 0.5] as const
  };
  return {
    buildingId,
    assetId,
    footprint,
    body: frame,
    contactShadow: frame,
    emissive: frame
  };
}

function childrenAt(
  container: { readonly children: readonly { readonly position: { x: number; y: number } }[] },
  position: { readonly x: number; readonly y: number }
): readonly { readonly position: { x: number; y: number } }[] {
  const screenPosition = {
    x: position.x * 56,
    y: position.y * 56
  };
  return container.children.filter(
    (child) =>
      child.position.x === screenPosition.x &&
      child.position.y === screenPosition.y
  );
}

function testAssetSet(): V5RuntimeVisualAssetSet {
  const assets = new Map<string, V5RuntimeVisualAsset>();
  for (const [assetId, variant, pass] of [
    ["asset.world.ground.warm-season", "base-01", "surface"],
    ["asset.world.ground.warm-season", "base-02", "surface"],
    ["asset.world.ground.warm-season", "wear-01", "surface"],
    ["asset.world.ground.warm-season", "wear-02", "surface"],
    ["asset.world.resource-node.forest", "baseline", "body"],
    ["asset.world.resource-node.forest", "baseline", "contact-shadow"],
    ["asset.building.processor.material-converter", "A", "body"],
    ["asset.building.processor.material-converter", "A", "contact-shadow"],
    ["asset.building.facility.research-core", "A", "body"],
    ["asset.building.facility.research-core", "A", "contact-shadow"],
    ["asset.building.facility.research-core", "B", "body"],
    ["asset.building.facility.research-core", "B", "contact-shadow"],
    ["asset.settlement.mvp.outpost-01", "baseline", "body"],
    ["asset.settlement.mvp.outpost-01", "baseline", "contact-shadow"]
  ] as const) {
    const asset = {
      assetId,
      variant,
      pass,
      topology: null,
      attachmentVariant: null,
      texture: Texture.WHITE,
      logicalSize: [56, 56] as const,
      anchor: [0.5, 0.5] as const
    } satisfies V5RuntimeVisualAsset;
    assets.set(
      v5VisualAssetKey(assetId, variant, pass),
      asset
    );
  }
  for (const topology of ["straight", "corner", "merge", "opposed"] as const) {
    const asset = {
      assetId: "asset.building.transport-belt",
      variant: "baseline",
      pass: "body",
      topology,
      attachmentVariant: null,
      texture: Texture.WHITE,
      logicalSize: [112, 112] as const,
      anchor: [0.5, 0.5] as const,
      visibleBounds: {
        x: 4,
        y: 4,
        width: topology === "merge" ? 100 : 92,
        height: topology === "opposed" ? 79 : 94
      }
    } satisfies V5RuntimeVisualAsset;
    assets.set(
      v5VisualAssetKey(
        asset.assetId,
        asset.variant,
        asset.pass,
        topology
      ),
      asset
    );
  }
  for (const topology of ["straight", "corner", "tee", "cross", "end"] as const) {
    const asset = {
      assetId: "asset.world.path.warm-dirt",
      variant: "baseline",
      pass: "surface",
      topology,
      attachmentVariant: null,
      texture: Texture.WHITE,
      logicalSize: [56, 56] as const,
      anchor: [0.5, 0.5] as const
    } satisfies V5RuntimeVisualAsset;
    assets.set(
      v5VisualAssetKey(
        asset.assetId,
        asset.variant,
        asset.pass,
        topology
      ),
      asset
    );
  }
  return {
    density: 1,
    manifest: {
      schemaVersion: 1,
      manifestId: "v5-mvp-runtime-visuals-v1",
      runtimeApproved: true,
      atlasSetId: "test",
      atlases: [],
      entries: []
    },
    assets
  };
}

function testConveyorAssetSet(): V5ConveyorRuntimeAssetSet {
  const assetsByStableId = new Map();
  return {
    density: 1,
    assetsByStableId,
    resolve: (segment) => ({
      stableAssetId: `test.${segment.pathKind}`,
      topology: segment.pathKind,
      texture: Texture.WHITE,
      logicalSize: [56, 56] as const,
      anchor: [0.5, 0.5] as const,
      edgeSet: null,
      outputDirections: []
    } as unknown as ReturnType<V5ConveyorRuntimeAssetSet["resolve"]>)
  };
}

function beltSegment(
  position: { readonly x: number; readonly y: number },
  pathKind: "merge" | "opposed" | "straight" | "corner"
): {
  readonly position: { readonly x: number; readonly y: number };
  readonly outputDirection: 0;
  readonly incomingSides: readonly [];
  readonly pathKind: "merge" | "opposed" | "straight" | "corner";
  readonly outputConnection: "none";
  readonly outputConnected: false;
} {
  return {
    position,
    outputDirection: 0,
    incomingSides: [],
    pathKind,
    outputConnection: "none",
    outputConnected: false
  };
}

function beltBuilding(
  position: { readonly x: number; readonly y: number }
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position,
    direction: 0,
    item: null,
    diagnostic: {
      state: "ready",
      reason: null,
      stateSinceTick: 0,
      stateDurationTicks: 0,
      blockedTicks: 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute: 0,
      currentRatePerMinute: 0,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
}

function processor(
  position: { readonly x: number; readonly y: number },
  direction: Direction = 0
): BuildingSnapshot {
  return {
    buildingId: "building.processor.material-converter",
    kind: "tuner",
    position,
    direction,
    item: null,
    processingTicks: 0,
    diagnostic: {
      state: "ready",
      reason: null,
      stateSinceTick: 0,
      stateDurationTicks: 0,
      blockedTicks: 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute: 0,
      currentRatePerMinute: 0,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
}

function civilizationSnapshot(
  stageId: "settlement-stage.dormant" | "settlement-stage.outpost",
  established: boolean
): CivilizationSnapshot {
  return {
    tick: 0,
    seed: 0,
    nextEventId: 0,
    worldBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 },
    activeEraId: "era.fireseed",
    readyEraId: null,
    headquarters: {
      id: "headquarters.mvp.core-01",
      buildingId: "building.hub",
      position: { x: 0, y: 0 },
      levelId: "headquarters-level.fireseed-core",
      project: null
    },
    settlement: {
      id: "settlement.mvp.outpost-01",
      definitionId: "settlement.mvp.outpost-01",
      position: OUTPOST_POSITION,
      established,
      stageId,
      project: null
    },
    supplyTargets: [],
    requirements: {
      technologyCompleted: false,
      headquartersAwakened: false,
      settlementOutpost: stageId === "settlement-stage.outpost",
      supplyQualified: false,
      ready: false
    },
    completedTechnologyIds: [],
    grantedCapabilityIds: [],
    activeObjectiveIds: []
  };
}
