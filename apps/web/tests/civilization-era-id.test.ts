import { CURRENT_ERA_IDS } from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import { translate } from "../src/localization/messages";
import {
  currentEraLocalizationKey,
  parseRuntimeEraId
} from "../src/application/civilization/era-id";

describe("Web current-era projection", () => {
  it("accepts exactly the ordered Content era registry", () => {
    expect(CURRENT_ERA_IDS.map((eraId) => parseRuntimeEraId(eraId)))
      .toEqual(CURRENT_ERA_IDS);
    expect(parseRuntimeEraId("era.unknown")).toBeNull();
    expect(parseRuntimeEraId("not-an-era")).toBeNull();
    expect(parseRuntimeEraId(null)).toBeNull();
  });

  it("projects a localized save label for every current era", () => {
    for (const eraId of CURRENT_ERA_IDS) {
      const key = currentEraLocalizationKey(eraId);
      expect(key).toBe(`ui.technology.${eraId}`);
      if (key === null) throw new Error(`Missing localization for ${eraId}`);
      expect(translate(key, "zh-CN")).not.toBe(key);
      expect(translate(key, "en")).not.toBe(key);
    }
    expect(currentEraLocalizationKey("era.unknown")).toBeNull();
  });
});
