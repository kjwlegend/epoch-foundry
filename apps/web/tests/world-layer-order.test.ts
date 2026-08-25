import { Container } from "pixi.js";
import { describe, expect, it } from "vitest";
import {
  attachHeadquartersIdentityLayerStack
} from "../src/presentation/renderer/world-layers";

describe("world lighting and headquarters receiving layer order", () => {
  it("keeps shadows, gate identity, body, emissive, and flame below function", () => {
    const world = new Container();
    const groundLighting = new Container({ label: "solar-ground-lighting" });
    const shadows = new Container({ label: "contact-shadow" });
    const gateBodies = new Container({ label: "gate-bodies" });
    const fenceNetwork = new Container({ label: "fence-network" });
    const identities = new Container({ label: "building-identity" });
    const emissive = new Container({ label: "emissive-mask" });
    const flame = new Container({ label: "flame" });
    const gateFunctional = new Container({ label: "gate-functional" });

    attachHeadquartersIdentityLayerStack(
      world,
      groundLighting,
      shadows,
      gateBodies,
      fenceNetwork,
      identities,
      emissive,
      flame,
      gateFunctional
    );

    expect(world.children.map(({ label }) => label)).toEqual([
      "solar-ground-lighting",
      "contact-shadow",
      "gate-bodies",
      "fence-network",
      "building-identity",
      "emissive-mask",
      "flame",
      "gate-functional"
    ]);
    world.destroy({ children: true });
  });
});
