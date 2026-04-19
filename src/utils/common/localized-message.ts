import type { TFunction } from 'i18next';

export interface LocalizedMessageValues {
  [key: string]: number | string;
}

export interface LocalizedMessage {
  fallback?: string;
  key?: string;
  values?: LocalizedMessageValues;
}

export function resolveLocalizedMessage(
  t: TFunction,
  message: LocalizedMessage | string | null | undefined
): string {
  if (!message) {
    return '';
  }

  if (typeof message === 'string') {
    return message;
  }

  if (message.key) {
    const translated = t(message.key, message.values);
    if (translated && translated !== message.key) {
      return translated;
    }
  }

  return message.fallback ?? message.key ?? '';
}
