import type { ResourceNodeSnapshot } from "@fluxloom/sim";
import { describe, expect, it } from "vitest";
import {
  projectTutorialResourceFocus
} from "../src/presentation/renderer/tutorial-resource-focus-model";

const VISIBLE = {
  minX: -5,
  maxX: 5,
  minY: -4,
  maxY: 4
} as const;

describe("tutorial resource focus", () => {
  it("marks one real visible forest target for the first extractor action", () => {
    const nodes = [
      node(0, 0, "resource-node.iron-surface"),
      node(4, 0, "resource-node.forest"),
      node(-2, 1, "resource-node.forest"),
      node(20, 0, "resource-node.forest")
    ];
    const focus = projectTutorialResourceFocus(
      nodes,
      VISIBLE,
      "tutorial.material.choose-extractor",
      { timeSeconds: 0, reducedMotion: true }
    );

    expect(focus).toMatchObject({
      resourceNodeId: "resource-node.forest",
      x: -112,
      y: 56
    });
    expect(
      nodes.some(
        ({ position, resourceNodeId }) =>
          position.x * 56 === focus?.x &&
          position.y * 56 === focus?.y &&
          resourceNodeId === focus?.resourceNodeId
      )
    ).toBe(true);
  });

  it("is input-order invariant and falls back to the nearest visible deposit", () => {
    const nodes = [
      node(3, 2, "resource-node.coal-layer"),
      node(-1, 0, "resource-node.iron-surface"),
      node(2, 0, "resource-node.gold-surface")
    ];
    const presentation = { timeSeconds: 1.2, reducedMotion: false };
    const forward = projectTutorialResourceFocus(
      nodes,
      VISIBLE,
      "tutorial.material.choose-extractor",
      presentation
    );
    const reverse = projectTutorialResourceFocus(
      [...nodes].reverse(),
      VISIBLE,
      "tutorial.material.choose-extractor",
      presentation
    );

    expect(reverse).toEqual(forward);
    expect(forward?.resourceNodeId).toBe("resource-node.iron-surface");
  });

  it("breathes in normal motion and remains fixed in reduced-motion mode", () => {
    const nodes = [node(0, 0, "resource-node.forest")];
    const first = projectTutorialResourceFocus(
      nodes,
      VISIBLE,
      "tutorial.material.place-extractor",
      { timeSeconds: 0, reducedMotion: false }
    );
    const later = projectTutorialResourceFocus(
      nodes,
      VISIBLE,
      "tutorial.material.place-extractor",
      { timeSeconds: 0.4, reducedMotion: false }
    );
    const reducedFirst = projectTutorialResourceFocus(
      nodes,
      VISIBLE,
      "tutorial.material.place-extractor",
      { timeSeconds: 0, reducedMotion: true }
    );
    const reducedLater = projectTutorialResourceFocus(
      nodes,
      VISIBLE,
      "tutorial.material.place-extractor",
      { timeSeconds: 99, reducedMotion: true }
    );

    expect(later?.extent).not.toBe(first?.extent);
    expect(later?.alpha).not.toBe(first?.alpha);
    expect(reducedLater).toEqual(reducedFirst);
  });

  it("does not invent an off-screen focus target", () => {
    expect(
      projectTutorialResourceFocus(
        [node(20, 20, "resource-node.forest")],
        VISIBLE,
        "tutorial.material.choose-extractor",
        { timeSeconds: 0, reducedMotion: false }
      )
    ).toBeNull();
  });
});

function node(
  x: number,
  y: number,
  resourceNodeId: ResourceNodeSnapshot["resourceNodeId"]
): ResourceNodeSnapshot {
  return { position: { x, y }, resourceNodeId };
}
