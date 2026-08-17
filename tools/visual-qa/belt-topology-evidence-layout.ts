import {
  ITEM_PROGRESS_MAX
} from "@fluxloom/sim";
import { VisualFixtureBuilder } from "./visual-fixture-builder";

/**
 * A compact, unobstructed truth scene for continuous-belt visual QA.
 * Every route and operating state is persisted through the regular SaveGame
 * model; the capture layer does not add synthetic geometry or labels.
 */
export function buildBeltTopologyEvidence(
  builder: VisualFixtureBuilder
): void {
  // Long straight into a complete west-to-south quarter turn, then a real
  // processor input seam and output belt.
  builder.addBelt(-3, -1, 1, "item.wood", 260);
  builder.addBelt(-2, -1, 1);
  builder.addBelt(-1, -1, 1, "item.wood", 640);
  builder.addBelt(0, -1, 1);
  builder.addBelt(1, -1, 2, "item.wood", 820);
  builder.addBelt(1, 0, 2);
  builder.addBelt(1, 1, 2, "item.wood", 460);
  builder.addConverter(
    1,
    2,
    2,
    "item.wood",
    22,
    "processing"
  );
  builder.addBelt(1, 3, 2, "item.wood-plank", 420);

  // Two physical incoming routes converge on (4, 1), continue east, and
  // terminate at (6, 1) with no receiver beyond the endpoint.
  builder.addBelt(2, 1, 1, "item.wood", 340);
  builder.addBelt(3, 1, 1);
  builder.addBelt(4, -1, 2, "item.coal", 520);
  builder.addBelt(4, 0, 2);
  builder.addBelt(4, 1, 1, "item.wood", 720);
  builder.addBelt(5, 1, 1, "item.coal", 410);
  builder.addBelt(6, 1, 1, "item.wood", 880);

  // Existing runtime facts provide the remaining two machine states.
  builder.addConverter(-2, 2, 1, null, 0, "waiting-input");
  builder.addConverter(
    4,
    2,
    2,
    "item.wood-plank",
    40,
    "blocked-output"
  );
  builder.addBelt(
    4,
    3,
    2,
    "item.wood-plank",
    ITEM_PROGRESS_MAX,
    "blocked-output"
  );
}
