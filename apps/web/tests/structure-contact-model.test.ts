import { CONTENT_CATALOG } from "@fluxloom/content";
import type {
  BuildingSnapshot,
  Direction,
  GridPosition
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import { projectBeltTopology } from "../src/presentation/renderer/belt-topology";
import { projectStructureContacts } from "../src/presentation/renderer/structure-contact-model";

describe("structure contact projection", () => {
  it("derives a continuous belt contact from actual directed topology", () => {
    const buildings = [
      belt({ x: -1, y: 0 }, 1),
      belt({ x: 0, y: 0 }, 2)
    ];
    const contacts = projectStructureContacts(
      buildings,
      CONTENT_CATALOG,
      projectBeltTopology(buildings),
      visible(-4, 4, -4, 4)
    );
    const beltContacts = contacts.filter(
      (contact) => contact.kind === "belt"
    );

    expect(beltContacts).toHaveLength(2);
    expect(beltContacts[1]?.branches[0]?.control).toEqual({
      x: 0,
      y: 0
    });
    for (const contact of beltContacts) {
      expect(contact.ambientWidth).toBeGreaterThan(
        contact.coreWidth
      );
      expect(contact.ambientWidth).toBeLessThanOrEqual(37);
      expect(contact.coreWidth).toBeLessThan(32);
      expect(contact.ambientOffsetY).toBeGreaterThan(
        contact.coreOffsetY
      );
    }
  });

  it("uses the resolved multi-cell footprint and a dedicated hub contact", () => {
    const forestry = extractor(
      "building.extractor.forestry",
      { x: 4, y: 5 },
      1
    );
    const contacts = projectStructureContacts(
      [forestry],
      CONTENT_CATALOG,
      new Map(),
      visible(-2, 7, -2, 8)
    );
    const hub = contacts.find(
      (contact) => contact.kind === "hub"
    );
    const machine = contacts.find(
      (contact) =>
        contact.kind === "footprint" &&
        contact.buildingId ===
          "building.extractor.forestry"
    );

    expect(hub).toMatchObject({
      kind: "hub",
      buildingId: "building.hub",
      centerX: 0,
      centerY: 0,
      ambient: {
        centerX: 7,
        centerY: 13,
        radiusX: 55,
        radiusY: 42
      },
      core: {
        centerX: 4,
        centerY: 9,
        radiusX: 47,
        radiusY: 34
      }
    });
    expect(machine).toMatchObject({
      width: CELL_SIZE + 50,
      height: CELL_SIZE + 50
    });
    if (machine?.kind === "footprint") {
      expect(machine.ambient.width).toBe(machine.width);
      expect(machine.core.width).toBeLessThan(machine.width);
      expect(machine.core.height).toBeLessThan(machine.height);
      expect(machine.ambient.top).toBeGreaterThan(
        machine.core.top
      );
    }
  });

  it("omits the hub when a distant camera would expand the contact cache", () => {
    const remoteMachine = extractor(
      "building.extractor",
      { x: 208, y: -170 },
      1
    );
    const contacts = projectStructureContacts(
      [remoteMachine],
      CONTENT_CATALOG,
      new Map(),
      visible(200, 220, -180, -160)
    );

    expect(contacts).toHaveLength(1);
    expect(contacts[0]).toMatchObject({
      kind: "footprint",
      buildingId: "building.extractor"
    });
    expect(
      contacts.some(
        (contact) => contact.kind === "hub"
      )
    ).toBe(false);
  });

  it("retains the hub contact through the one-cell camera margin", () => {
    const contacts = projectStructureContacts(
      [],
      CONTENT_CATALOG,
      new Map(),
      visible(1, 8, 0, 8)
    );

    expect(contacts).toHaveLength(1);
    expect(contacts[0]).toMatchObject({
      kind: "hub",
      buildingId: "building.hub"
    });
  });

  it("is invariant to building order and duplicate anchor projections", () => {
    const buildings = [
      extractor("building.extractor", { x: 9, y: -4 }, 0),
      belt({ x: 10, y: -4 }, 1),
      belt({ x: 11, y: -4 }, 1),
      extractor("building.extractor", { x: 9, y: -4 }, 0)
    ];
    const topology = projectBeltTopology(buildings.slice(0, 3));
    const projected = projectStructureContacts(
      buildings,
      CONTENT_CATALOG,
      topology,
      visible(7, 13, -6, -2)
    );
    const reorderedBuildings = [...buildings].reverse();
    const reordered = projectStructureContacts(
      reorderedBuildings,
      CONTENT_CATALOG,
      topology,
      visible(7, 13, -6, -2)
    );

    expect(reordered).toEqual(projected);
    expect(
      projected.filter(
        (contact) =>
          contact.kind === "footprint" &&
          contact.buildingId === "building.extractor"
      )
    ).toHaveLength(1);
  });

  it("keeps shared machine contact identical across adjacent clipped inputs", () => {
    const shared = extractor(
      "building.extractor.forestry",
      { x: 20, y: 3 },
      1
    );
    const left = projectStructureContacts(
      [
        extractor("building.extractor", { x: 17, y: 3 }, 1),
        shared
      ],
      CONTENT_CATALOG,
      new Map(),
      visible(16, 21, 0, 6)
    );
    const right = projectStructureContacts(
      [
        shared,
        extractor("building.extractor", { x: 23, y: 3 }, 1)
      ],
      CONTENT_CATALOG,
      new Map(),
      visible(19, 24, 0, 6)
    );

    expect(
      left.find(
        (contact) =>
          contact.kind === "footprint" &&
          contact.buildingId === "building.extractor.forestry"
      )
    ).toEqual(
      right.find(
        (contact) =>
          contact.kind === "footprint" &&
          contact.buildingId === "building.extractor.forestry"
      )
    );
  });

  it("keeps contacts finite and coordinate-stable at plus/minus 100,000 cells", () => {
    const buildings = [
      extractor(
        "building.extractor",
        { x: -100_000, y: -100_000 },
        2
      ),
      belt({ x: 100_000, y: 100_000 }, 3)
    ];
    const topology = projectBeltTopology(buildings);
    const projected = projectStructureContacts(
      buildings,
      CONTENT_CATALOG,
      topology,
      visible(-100_001, 100_001, -100_001, 100_001)
    );
    const repeated = projectStructureContacts(
      [...buildings].reverse(),
      CONTENT_CATALOG,
      topology,
      visible(-100_001, 100_001, -100_001, 100_001)
    );

    expect(repeated).toEqual(projected);
    const negative = projected.find(
      (contact) =>
        contact.kind === "footprint" &&
        contact.buildingId === "building.extractor"
    );
    const positive = projected.find(
      (contact) =>
        contact.kind === "belt" &&
        contact.centerX === 100_000 * CELL_SIZE
    );
    expect(negative).toMatchObject({
      left: -100_000 * CELL_SIZE - 25,
      top: -100_000 * CELL_SIZE - 25
    });
    expect(positive).toMatchObject({
      kind: "belt",
      centerX: 100_000 * CELL_SIZE,
      centerY: 100_000 * CELL_SIZE
    });
    for (const contact of projected) {
      for (const value of contactNumbers(contact)) {
        expect(Number.isFinite(value)).toBe(true);
      }
    }
  });
});

function contactNumbers(
  contact: ReturnType<typeof projectStructureContacts>[number]
): number[] {
  if (contact.kind === "hub") {
    return [
      contact.centerX,
      contact.centerY,
      contact.ambient.centerX,
      contact.ambient.centerY,
      contact.ambient.radiusX,
      contact.ambient.radiusY,
      contact.core.centerX,
      contact.core.centerY,
      contact.core.radiusX,
      contact.core.radiusY
    ];
  }
  if (contact.kind === "belt") {
    return [
      contact.centerX,
      contact.centerY,
      contact.ambientOffsetX,
      contact.ambientOffsetY,
      contact.ambientWidth,
      contact.coreOffsetX,
      contact.coreOffsetY,
      contact.coreWidth
    ];
  }
  return [
    contact.left,
    contact.top,
    contact.width,
    contact.height,
    contact.ambient.left,
    contact.ambient.top,
    contact.ambient.width,
    contact.ambient.height,
    contact.core.left,
    contact.core.top,
    contact.core.width,
    contact.core.height
  ];
}

function visible(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
) {
  return { minX, maxX, minY, maxY };
}

function belt(
  position: GridPosition,
  direction: Direction
): BuildingSnapshot {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position,
    direction,
    item: null,
    diagnostic: diagnostic()
  };
}

function extractor(
  buildingId: Extract<
    BuildingSnapshot,
    { kind: "extractor" }
  >["buildingId"],
  position: GridPosition,
  direction: Direction
): BuildingSnapshot {
  return {
    buildingId,
    kind: "extractor",
    position,
    direction,
    sourceStates: [],
    outputQueue: [],
    diagnostic: diagnostic()
  };
}

function diagnostic(): BuildingSnapshot["diagnostic"] {
  return {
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
  };
}
