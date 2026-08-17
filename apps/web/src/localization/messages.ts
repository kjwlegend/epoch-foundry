import { CONTENT_MESSAGES_EN } from "./content-messages-en";
import { CONTENT_MESSAGES_ZH_CN } from "./content-messages-zh-cn";
import { UI_MESSAGES_EN } from "./ui-messages-en";
import {
  UI_MESSAGES_ZH_CN,
  type UiMessageKey
} from "./ui-messages-zh-cn";

export type Locale = "zh-CN" | "en";
export type MessageKey = UiMessageKey | string;
export type MessageValues = Readonly<
  Record<string, string | number>
>;
export type LocaleMessageOverlay = Readonly<
  Partial<
    Record<Locale, Readonly<Record<string, string>>>
  >
>;

export const LOCALIZED_MESSAGES: Readonly<
  Record<Locale, Readonly<Record<string, string>>>
> = {
  "zh-CN": {
    ...CONTENT_MESSAGES_ZH_CN,
    ...UI_MESSAGES_ZH_CN
  },
  en: {
    ...CONTENT_MESSAGES_EN,
    ...UI_MESSAGES_EN
  }
};

export function translate(
  key: MessageKey,
  locale: Locale = "zh-CN",
  values: MessageValues = {},
  messageOverlay: LocaleMessageOverlay | null = null
): string {
  const template =
    messageOverlay?.[locale]?.[key] ??
    LOCALIZED_MESSAGES[locale][key] ??
    LOCALIZED_MESSAGES["zh-CN"][key] ??
    key;
  return template.replace(/\{([a-zA-Z0-9_-]+)\}/g, (_, name) =>
    Object.hasOwn(values, name) ? String(values[name]) : `{${name}}`
  );
}
