import { SIMULATION_CONTENT } from "@fluxloom/content";
import {
  Simulation,
  decodeSave
} from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  PLACEMENT_PREVIEW_CAPTURE_ENVIRONMENT,
  PLACEMENT_PREVIEW_PROFILES,
  PLACEMENT_PREVIEW_STATES,
  PLACEMENT_PREVIEW_ZOOMS,
  assertPlacementPreviewArtStatus,
  createPlacementPreviewCaptureEnvironment,
  createPlacementPreviewCapturePlans,
  createPlacementPreviewFixture,
  noOpPlacementPreviewProfiles,
  placementPreviewArtModeFromEnvironment
} from "../placement-preview-capture-config";

describe("interactive placement preview capture matrix", () => {
  it("builds the accepted 54-capture matrix", () => {
    const plans = createPlacementPreviewCapturePlans();

    expect(plans).toHaveLength(54);
    expect(new Set(plans.map(({ id }) => id)).size).toBe(54);
    expect(new Set(plans.map(({ filename }) => filename)).size).toBe(
      54
    );
    expect(PLACEMENT_PREVIEW_STATES.map(({ id }) => id)).toEqual([
      "belt-empty",
      "belt-reorient",
      "extractor-resource",
      "extractor-ground",
      "occupied",
      "hub-protected",
      "demolish-building",
      "demolish-empty",
      "locked-tool"
    ]);
    expect(
      PLACEMENT_PREVIEW_STATES.map((state) =>
        state.authority === "locked-tool"
          ? state.buildingId
          : state.selection.type === "building"
            ? state.selection.buildingId
            : state.selection.tool
      )
    ).toEqual([
      "building.belt",
      "building.belt",
      "building.extractor",
      "building.extractor",
      "building.extractor",
      "building.belt",
      "demolish",
      "demolish",
      "building.processor.material-converter"
    ]);
    expect(PLACEMENT_PREVIEW_PROFILES.map(({ id }) => id)).toEqual([
      "default",
      "achromatopsia",
      "contrast-more"
    ]);
    expect(PLACEMENT_PREVIEW_ZOOMS).toEqual([
      expect.objectContaining({ expectedZoom: 1 }),
      expect.objectContaining({ expectedZoom: 0.5 })
    ]);
  });

  it("fixes viewport, DPR, motion, locale, and candidate art", () => {
    expect(PLACEMENT_PREVIEW_CAPTURE_ENVIRONMENT).toEqual({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: "reduce",
      artMode: "candidate-v0",
      machineArt: "candidate-v0",
      extractorArt: "turntable-v2"
    });
  });

  it("selects the procedural fallback matrix only through its explicit environment value", () => {
    expect(
      placementPreviewArtModeFromEnvironment({})
    ).toBe("candidate-v0");
    expect(
      placementPreviewArtModeFromEnvironment({
        FLUXLOOM_PLACEMENT_PREVIEW_ART: "procedural"
      })
    ).toBe("procedural");
    expect(
      createPlacementPreviewCaptureEnvironment("procedural")
    ).toEqual({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      locale: "zh-CN",
      colorScheme: "dark",
      reducedMotion: "reduce",
      artMode: "procedural",
      machineArt: "procedural",
      extractorArt: "rotated-v0"
    });
    expect(() =>
      placementPreviewArtModeFromEnvironment({
        FLUXLOOM_PLACEMENT_PREVIEW_ART: "candidate"
      })
    ).toThrow(
      "FLUXLOOM_PLACEMENT_PREVIEW_ART must be candidate-v0 or procedural"
    );
  });

  it("requires exact requested and actual procedural art with no failure fallback", () => {
    const environment =
      createPlacementPreviewCaptureEnvironment("procedural");
    const expected = {
      requestedMachineArt: "procedural",
      actualMachineArt: "procedural",
      requestedExtractorArt: "rotated-v0",
      actualExtractorArt: "rotated-v0",
      fallback: null
    };

    expect(() =>
      assertPlacementPreviewArtStatus(
        expected,
        environment,
        "procedural-capture"
      )
    ).not.toThrow();
    expect(() =>
      assertPlacementPreviewArtStatus(
        {
          ...expected,
          actualMachineArt: "candidate-v0"
        },
        environment,
        "procedural-capture"
      )
    ).toThrow("renderer art status mismatch");
    expect(() =>
      assertPlacementPreviewArtStatus(
        {
          ...expected,
          fallback: "machine-atlas-load-failed"
        },
        environment,
        "procedural-capture"
      )
    ).toThrow("renderer art status mismatch");
  });

  it("builds a deterministic fixture with resource, ground, occupied, and locked facts", () => {
    const fixture = createPlacementPreviewFixture();
    const save = decodeSave(
      fixture.serialized,
      SIMULATION_CONTENT
    );
    const simulation = Simulation.fromSave(
      save,
      SIMULATION_CONTENT
    );

    expect(fixture.seed).toBe(0);
    expect(fixture.tick).toBe(2_400);
    expect(simulation.getResourceNode({ x: -6, y: 0 })).not.toBeNull();
    expect(simulation.getResourceNode({ x: -5, y: 0 })).toBeNull();
    expect(
      simulation.getBuilding({ x: -4, y: 0 })?.buildingId
    ).toBe("building.belt");
    expect(
      simulation.isContentUnlocked(
        "building.processor.material-converter"
      )
    ).toBe(false);
    expect(createPlacementPreviewFixture().serialized).toBe(
      fixture.serialized
    );
  });

  it("keeps locked-tool distinct from the eight DOM placement previews", () => {
    const worldStates = PLACEMENT_PREVIEW_STATES.filter(
      ({ authority }) => authority === "placement-preview"
    );
    const lockedStates = PLACEMENT_PREVIEW_STATES.filter(
      ({ authority }) => authority === "locked-tool"
    );

    expect(worldStates).toHaveLength(8);
    expect(lockedStates).toEqual([
      expect.objectContaining({ id: "locked-tool" })
    ]);
    expect(
      worldStates.flatMap((state) =>
        state.authority === "placement-preview"
          ? [state.expected.reason]
          : []
      )
    ).toEqual(
      expect.arrayContaining([
        "none",
        "occupied",
        "hub",
        "extractor-needs-resource",
        "nothing-to-demolish"
      ])
    );
  });

  it("rejects missing or visually identical emulation profiles", () => {
    const captures = createPlacementPreviewCapturePlans().map(
      ({ state, zoom, profile }, index) => ({
        stateId: state.id,
        zoomId: zoom.id,
        profile: { id: profile.id },
        sha256:
          profile.id === "contrast-more"
            ? `default-${state.id}-${zoom.id}`
            : `${profile.id}-${index}`
      })
    );
    for (const state of PLACEMENT_PREVIEW_STATES) {
      for (const zoom of PLACEMENT_PREVIEW_ZOOMS) {
        const record = captures.find(
          ({ stateId, zoomId, profile }) =>
            stateId === state.id &&
            zoomId === zoom.id &&
            profile.id === "default"
        );
        if (record) {
          record.sha256 = `default-${state.id}-${zoom.id}`;
        }
      }
    }

    expect(noOpPlacementPreviewProfiles(captures)).toEqual(
      PLACEMENT_PREVIEW_STATES.flatMap((state) =>
        PLACEMENT_PREVIEW_ZOOMS.map(
          ({ id }) => `${state.id}:${id}:contrast-more:no-op`
        )
      )
    );
  });
});
