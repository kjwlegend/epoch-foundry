import { describe, expect, it } from "vitest";
import {
  placementErrorNotice
} from "../src/application/controllers/build-tool-notices";
import { translate } from "../src/localization/messages";

describe("extractor placement notices", () => {
  const cases = [
    [
      "extractor-needs-resource",
      "notice.placement.extractor-needs-resource"
    ],
    [
      "extractor-wrong-resource",
      "notice.placement.extractor-wrong-resource"
    ],
    [
      "extractor-mixed-resources",
      "notice.placement.extractor-mixed-resources"
    ],
    [
      "extractor-needs-single-source",
      "notice.placement.extractor-needs-single-source"
    ]
  ] as const;

  it.each(cases)(
    "keeps %s distinct from other simulation reasons",
    (reason, key) => {
      expect(placementErrorNotice(reason)).toEqual({ key });
    }
  );

  it.each(cases)(
    "gives %s a concrete recovery action in both locales",
    (_reason, key) => {
      expect(translate(key, "zh-CN")).toMatch(/移动|旋转|改用/);
      expect(translate(key, "en")).toMatch(
        /move|rotate|choose/i
      );
    }
  );
});
