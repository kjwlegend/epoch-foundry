import type { VNode } from "preact";
import { describe, expect, it } from "vitest";
import {
  LocalizationProvider
} from "../src/localization/localization-context";
import type {
  LocaleMessageOverlay
} from "../src/localization/messages";

describe("LocalizationProvider message overlay", () => {
  it("scopes the supplied overlay to its own Provider value", () => {
    const overlay: LocaleMessageOverlay = {
      en: {
        "content.test.localization-provider.name":
          "Test localization provider"
      }
    };
    const withOverlay = providerValue(
      LocalizationProvider({
        locale: "en",
        messageOverlay: overlay,
        children: null
      })
    );
    const withoutOverlay = providerValue(
      LocalizationProvider({
        locale: "en",
        children: null
      })
    );

    expect(withOverlay).toEqual({
      locale: "en",
      messageOverlay: overlay
    });
    expect(withoutOverlay).toEqual({
      locale: "en",
      messageOverlay: null
    });
  });

  it("retains the existing locale-only Provider call shape", () => {
    expect(
      providerValue(
        LocalizationProvider({
          locale: "zh-CN",
          children: "world"
        })
      )
    ).toEqual({
      locale: "zh-CN",
      messageOverlay: null
    });
  });
});

function providerValue(vnode: VNode) {
  return (
    vnode as VNode<{
      readonly value: {
        readonly locale: string;
        readonly messageOverlay:
          | LocaleMessageOverlay
          | null;
      };
    }>
  ).props.value;
}
