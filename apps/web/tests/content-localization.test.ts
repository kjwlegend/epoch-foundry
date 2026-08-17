import {
  CONTENT_CATALOG,
  catalogLocalizationKeys
} from "@fluxloom/content";
import { describe, expect, it } from "vitest";
import {
  LOCALIZED_MESSAGES,
  translate,
  type LocaleMessageOverlay
} from "../src/localization/messages";

describe("content localization", () => {
  it("covers every declarative content key in both supported locales", () => {
    const requiredKeys = catalogLocalizationKeys(
      CONTENT_CATALOG
    );

    for (const [locale, messages] of Object.entries(
      LOCALIZED_MESSAGES
    )) {
      const missing = requiredKeys.filter(
        (key) => !messages[key]?.trim()
      );
      expect(missing, `${locale} is missing content copy`).toEqual(
        []
      );
    }
  });

  it("does not leave localized values equal to their lookup keys", () => {
    for (const messages of Object.values(LOCALIZED_MESSAGES)) {
      for (const [key, value] of Object.entries(messages)) {
        expect(value).not.toBe(key);
      }
    }
  });

  it("localizes the Fireseed Asset taxonomy instead of exposing an internal key", () => {
    expect(translate("ui.asset.taxonomy.fireseed", "zh-CN")).toBe("火种资源");
    expect(translate("ui.asset.taxonomy.fireseed", "en")).toBe("Fireseed resources");
  });

  it("localizes every era taxonomy and advanced item label used by Asset", () => {
    for (const era of [
      "fireseed", "frontier", "steam", "electric", "automation",
      "planetary", "starseed"
    ]) {
      const key = `ui.asset.taxonomy.${era}`;
      expect(translate(key, "zh-CN")).not.toBe(key);
      expect(translate(key, "en")).not.toBe(key);
    }
    for (const item of CONTENT_CATALOG.items) {
      expect(translate(item.nameKey, "zh-CN")).not.toBe(item.nameKey);
      expect(translate(item.nameKey, "en")).not.toBe(item.nameKey);
    }
  });

  it("uses the frozen Lumber mill display name without changing its localization key", () => {
    expect(
      translate("content.building.material-converter.name", "zh-CN")
    ).toBe("木材厂");
    expect(
      translate("content.building.material-converter.name", "en")
    ).toBe("Lumber mill");
  });

  it("keeps the complete UI and content key set equal across locales", () => {
    const chineseKeys = Object.keys(
      LOCALIZED_MESSAGES["zh-CN"]
    ).sort();
    const englishKeys = Object.keys(LOCALIZED_MESSAGES.en).sort();
    expect(englishKeys).toEqual(chineseKeys);
  });

  it("interpolates named values without interpreting markup", () => {
    expect(
      translate("ui.mission.rate", "en", {
        current: 45,
        required: "<60>"
      })
    ).toBe("45 / <60> per minute");
    expect(
      translate("ui.mission.rate", "zh-CN", {
        current: 45,
        required: 60
      })
    ).toBe("45 / 60 每分钟");
  });

  it("uses a locale overlay before production copy while preserving interpolation", () => {
    const overlay: LocaleMessageOverlay = {
      en: {
        "ui.mission.rate":
          "QA route: {current} of {required}",
        "content.test.localization-overlay.name":
          "Test overlay {variant}"
      },
      "zh-CN": {
        "content.test.localization-overlay.name":
          "测试覆盖文案 {variant}"
      }
    };

    expect(
      translate(
        "ui.mission.rate",
        "en",
        { current: 39, required: 40 },
        overlay
      )
    ).toBe("QA route: 39 of 40");
    expect(
      translate(
        "content.test.localization-overlay.name",
        "zh-CN",
        { variant: "T" },
        overlay
      )
    ).toBe("测试覆盖文案 T");
  });

  it("falls back from a locale overlay to production locale, Chinese, and finally the key without mutating production messages", () => {
    const before = JSON.stringify(LOCALIZED_MESSAGES);
    const overlay: LocaleMessageOverlay = {
      en: {
        "content.qa.only": "QA only"
      }
    };

    expect(
      translate("ui.tools.inspect", "en", {}, overlay)
    ).toBe(translate("ui.tools.inspect", "en"));
    expect(
      translate("content.qa.missing", "en", {}, overlay)
    ).toBe("content.qa.missing");
    expect(JSON.stringify(LOCALIZED_MESSAGES)).toBe(before);
  });

  it("keeps default translation output byte-for-byte unchanged when no overlay is supplied", () => {
    expect(
      translate("ui.mission.rate", "en", {
        current: 45,
        required: "<60>"
      })
    ).toBe("45 / <60> per minute");
    expect(
      translate("content.qa.unknown", "zh-CN")
    ).toBe("content.qa.unknown");
  });

  it("does not duplicate the directional prefix in Chinese output copy", () => {
    expect(
      translate("ui.local-flow.output-direction", "zh-CN", {
        direction: "向右"
      })
    ).toBe("输出方向：向右");
    expect(
      translate("ui.extractor.aria", "zh-CN", {
        building: "地表矿机",
        state: "采集中",
        width: 2,
        height: 1,
        sources: 2,
        length: 0,
        capacity: 3,
        direction: "向右",
        x: 6,
        y: 0
      })
    ).not.toContain("向向");
  });
});
