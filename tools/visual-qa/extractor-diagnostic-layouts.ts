import { ITEM_PROGRESS_MAX } from "@fluxloom/sim";
import { VisualFixtureBuilder } from "./visual-fixture-builder";

export function buildExtractorCardinals(
  builder: VisualFixtureBuilder
): void {
  builder.addExtractor(-2, -4, 0, "item.iron-ore");
  builder.addBelt(-2, -5, 0, "item.iron-ore", 520);

  builder.addExtractor(3, -4, 1, "item.iron-ore");
  builder.addBelt(4, -4, 1, "item.iron-ore", 520);

  builder.addExtractor(-4, 2, 2, "item.iron-ore");
  builder.addBelt(-4, 3, 2, "item.iron-ore", 520);

  builder.addExtractor(1, 4, 3, "item.wood");
  builder.addBelt(0, 4, 3, "item.wood", 520);
}

export function buildExtractorStates(
  builder: VisualFixtureBuilder
): void {
  builder.addExtractor(-2, -4, 1, null, "collecting");
  builder.addBelt(-1, -4, 1);

  builder.addExtractor(
    3,
    -4,
    1,
    "item.iron-ore",
    "ready-to-output"
  );
  builder.addBelt(4, -4, 1);

  builder.addExtractor(
    -6,
    0,
    1,
    "item.wood",
    "disconnected-output"
  );

  builder.addExtractor(
    -4,
    2,
    1,
    "item.iron-ore",
    "blocked-output"
  );
  builder.addBelt(
    -3,
    2,
    1,
    "item.iron-ore",
    ITEM_PROGRESS_MAX,
    "ready-to-output"
  );

  builder.addExtractor(
    1,
    4,
    1,
    "item.wood",
    "blocked-output"
  );
  builder.addBelt(
    2,
    4,
    1,
    "item.wood",
    ITEM_PROGRESS_MAX,
    "ready-to-output"
  );
}
