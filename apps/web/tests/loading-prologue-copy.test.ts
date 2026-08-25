import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { UI_MESSAGES_EN } from "../src/localization/ui-messages-en";
import { UI_MESSAGES_ZH_CN } from
  "../src/localization/ui-messages-zh-cn";

const COPY_AUTHORITY_SHA256 =
  "d4e645bfb47c9897dc4241931fa92b45c96049b310b6d95929851b8f6f0cc441";
const LOCALIZED_COPY_SHA256 =
  "97787dead864b37ea29ca74a1edfe2372d01c4b14f27f371686c0061b599863b";

function extractCopy(catalog: Readonly<Record<string, string>>) {
  return {
    eyebrow: catalog["ui.loadingPrologue.eyebrow"],
    cards: Array.from({ length: 8 }, (_, index) => {
      const number = String(index + 1).padStart(2, "0");
      const prefix = `ui.loadingPrologue.severance.p${number}`;
      return {
        title: catalog[`${prefix}.title`],
        narration: catalog[`${prefix}.narration`],
        alt: catalog[`${prefix}.alt`]
      };
    })
  };
}

describe("loading prologue copy authority", () => {
  it("keeps all eight title, narration and alt triples exact in both locales", () => {
    const localizedCopy = {
      "zh-CN": extractCopy(UI_MESSAGES_ZH_CN),
      en: extractCopy(UI_MESSAGES_EN)
    };

    expect(COPY_AUTHORITY_SHA256).toHaveLength(64);
    expect(createHash("sha256")
      .update(JSON.stringify(localizedCopy))
      .digest("hex"))
      .toBe(LOCALIZED_COPY_SHA256);
  });
});
