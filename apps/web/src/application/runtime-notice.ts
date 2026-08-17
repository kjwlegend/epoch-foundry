import type {
  MessageKey,
  MessageValues
} from "../localization/messages";

export interface RuntimeNotice {
  readonly key: MessageKey;
  readonly values?: MessageValues;
}

export function notice(
  key: MessageKey,
  values?: MessageValues
): RuntimeNotice {
  return values ? { key, values } : { key };
}
