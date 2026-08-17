import { describe, expect, it } from "vitest";
import { validateContentCatalog } from "../src";
import {
  FIVE_RESOURCE_EXTRACTION_BROKEN_CATALOGS
} from "./fixtures/five-resource-extraction-broken-catalogs";

describe("five-resource extraction broken F1 fixtures", () => {
  for (const fixture of FIVE_RESOURCE_EXTRACTION_BROKEN_CATALOGS) {
    it(`rejects ${fixture.name}`, () => {
      expect(() =>
        validateContentCatalog(fixture.catalog)
      ).toThrow(fixture.error);
    });
  }
});
