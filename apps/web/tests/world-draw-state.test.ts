import { SIMULATION_CONTENT } from "@fluxloom/content";
import { Simulation } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  createWorldDrawState,
  isSameWorldDrawState
} from "../src/presentation/renderer/world-draw-state";
import type { RenderFrame } from "../src/presentation/renderer/world-frame";
import { projectSolarCalendar } from "../src/application/solar-calendar-view-model";
import { projectLightingPresentation } from "../src/application/lighting-presentation-model";
import {
  CONTENT_CATALOG,
  FIRESEED_LIGHTING_PRESENTATION_V1,
  SOLAR_CALENDAR_V1
} from "@fluxloom/content";

describe("world draw state", () => {
  const visible = {
    minX: -10,
    maxX: 10,
    minY: -5,
    maxY: 5
  };

  it("skips redraws only while all visible presentation inputs are equal", () => {
    const simulation = new Simulation(
      undefined,
      SIMULATION_CONTENT
    );
    const frame = createFrame(simulation.worldSnapshot(visible));
    const previous = createWorldDrawState(visible, frame, false);

    expect(
      isSameWorldDrawState(
        previous,
        createWorldDrawState(visible, frame, false)
      )
    ).toBe(true);
    expect(
      isSameWorldDrawState(
        previous,
        createWorldDrawState(
          { ...visible, maxX: 11 },
          frame,
          false
        )
      )
    ).toBe(false);
    expect(
      isSameWorldDrawState(
        previous,
        createWorldDrawState(
          visible,
          { ...frame, hovered: { x: 1, y: 2 } },
          false
        )
      )
    ).toBe(false);
    expect(
      isSameWorldDrawState(
        previous,
        createWorldDrawState(
          visible,
          {
            ...frame,
            preview: {
              mode: "place",
              allowed: false,
              reason: "occupied",
              buildingId: "building.belt",
              runtimeKind: "belt",
              spatial: previewSpatial()
            }
          },
          false
        )
      )
    ).toBe(false);
    expect(
      isSameWorldDrawState(
        previous,
        createWorldDrawState(
          visible,
          {
            ...frame,
            inspectionFocusPosition: { x: 1, y: 2 }
          },
          false
        )
      )
    ).toBe(false);
    expect(
      isSameWorldDrawState(
        createWorldDrawState(
          visible,
          {
            ...frame,
            inspectionFocusPosition: { x: 1, y: 2 }
          },
          false
        ),
        createWorldDrawState(
          visible,
          {
            ...frame,
            inspectionFocusPosition: { x: 1, y: 2 }
          },
          false
        )
      )
    ).toBe(true);

    simulation.tickSteps(1);
    expect(
      isSameWorldDrawState(
        previous,
        createWorldDrawState(
          visible,
          createFrame(simulation.worldSnapshot(visible)),
          false
        )
      )
    ).toBe(false);
  });

  it("compares and clones every spatial preview coordinate", () => {
    const simulation = new Simulation(
      undefined,
      SIMULATION_CONTENT
    );
    const frame = {
      ...createFrame(simulation.worldSnapshot(visible)),
      preview: {
        mode: "place",
        allowed: false,
        reason: "occupied",
        buildingId: "building.extractor.surface-mine",
        runtimeKind: "extractor",
        spatial: previewSpatial()
      }
    } satisfies RenderFrame;
    const previous = createWorldDrawState(visible, frame, false);
    const equal = createWorldDrawState(visible, frame, false);

    expect(isSameWorldDrawState(previous, equal)).toBe(true);
    expect(previous.preview).not.toBe(frame.preview);
    expect(previous.preview?.spatial.footprint).not.toBe(
      frame.preview.spatial.footprint
    );

    for (const spatial of [
      {
        ...previewSpatial(),
        footprint: [{ x: 5, y: 0 }]
      },
      {
        ...previewSpatial(),
        sourcePositions: [{ x: 6, y: 0 }]
      },
      {
        ...previewSpatial(),
        portTargets: [
          {
            ...previewSpatial().portTargets[0]!,
            status: "connectable" as const
          }
        ]
      },
      {
        ...previewSpatial(),
        outputTarget: { x: 7, y: 0 }
      },
      {
        ...previewSpatial(),
        conflictPosition: { x: 5, y: 0 }
      }
    ]) {
      const changed = createWorldDrawState(
        visible,
        {
          ...frame,
          preview: {
            ...frame.preview,
            spatial
          }
        },
        false
      );
      expect(isSameWorldDrawState(previous, changed)).toBe(false);
    }
  });

  it("skips reduced-motion subframes but redraws on the next authoritative snapshot", () => {
    const simulation = new Simulation(
      undefined,
      SIMULATION_CONTENT
    );
    const snapshot = simulation.worldSnapshot(visible);
    const frame = createFrame(snapshot);
    const first = createWorldDrawState(visible, frame, true);
    const subframe = createWorldDrawState(
      visible,
      { ...frame, presentationTimeSeconds: 0.037 },
      true
    );

    expect(isSameWorldDrawState(first, subframe)).toBe(true);
    expect(
      isSameWorldDrawState(
        createWorldDrawState(visible, frame, false),
        createWorldDrawState(
          visible,
          { ...frame, presentationTimeSeconds: 0.037 },
          false
        )
      )
    ).toBe(false);

    simulation.tickSteps(1);
    expect(
      isSameWorldDrawState(
        first,
        createWorldDrawState(
          visible,
          createFrame(simulation.worldSnapshot(visible)),
          true
        )
      )
    ).toBe(false);
  });
});

function createFrame(
  snapshot: ReturnType<Simulation["worldSnapshot"]>
): RenderFrame {
  const solarCalendar = projectSolarCalendar(
    1,
    snapshot.tick,
    SOLAR_CALENDAR_V1
  );
  return {
    snapshot,
    presentationTimeSeconds: snapshot.tick / 20,
    simulationPaused: false,
    solarCalendar,
    lighting: projectLightingPresentation({
      simulationTick: snapshot.tick,
      calendar: solarCalendar,
      civilization: null,
      buildings: [],
      catalog: CONTENT_CATALOG,
      lighting: FIRESEED_LIGHTING_PRESENTATION_V1
    }),
    hovered: null,
    selectedTool: {
      type: "building",
      buildingId: "building.belt"
    },
    selectedDirection: 1,
    preview: null,
    selectedPosition: null,
    inspectionFocusPosition: null,
    tutorialStepId: snapshot.tutorialStepId
  };
}

function previewSpatial() {
  return {
    anchor: { x: 5, y: 0 },
    footprint: [
      { x: 5, y: 0 },
      { x: 6, y: 0 }
    ],
    sourcePositions: [
      { x: 5, y: 0 },
      { x: 6, y: 0 }
    ],
    portTargets: [
      {
        portId: "output.front",
        kind: "output" as const,
        side: "front" as const,
        position: { x: 4, y: 0 },
        status: "empty" as const,
        neighbor: {
          kind: "empty" as const,
          position: { x: 4, y: 0 }
        }
      }
    ],
    outputTarget: { x: 4, y: 0 },
    conflictPosition: { x: 6, y: 0 }
  };
}
