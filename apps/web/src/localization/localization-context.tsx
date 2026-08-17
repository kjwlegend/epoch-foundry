import { createContext, type ComponentChildren } from "preact";
import { useContext } from "preact/hooks";
import {
  translate,
  type LocaleMessageOverlay,
  type Locale,
  type MessageKey,
  type MessageValues
} from "./messages";

interface LocalizationContextValue {
  readonly locale: Locale;
  readonly messageOverlay: LocaleMessageOverlay | null;
}

const DEFAULT_LOCALIZATION_CONTEXT:
  LocalizationContextValue = Object.freeze({
    locale: "zh-CN",
    messageOverlay: null
  });

const LocalizationContext =
  createContext<LocalizationContextValue>(
    DEFAULT_LOCALIZATION_CONTEXT
  );

export function LocalizationProvider({
  locale,
  messageOverlay = null,
  children
}: {
  readonly locale: Locale;
  readonly messageOverlay?: LocaleMessageOverlay | null;
  readonly children: ComponentChildren;
}) {
  return (
    <LocalizationContext.Provider
      value={{ locale, messageOverlay }}
    >
      {children}
    </LocalizationContext.Provider>
  );
}

export function useLocale(): Locale {
  return useContext(LocalizationContext).locale;
}

export function useTranslation() {
  const { locale, messageOverlay } = useContext(
    LocalizationContext
  );
  return (
    key: MessageKey,
    values: MessageValues = {}
  ): string =>
    translate(key, locale, values, messageOverlay);
}
