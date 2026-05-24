import type { TFunction } from 'i18next';
import type {
  LocalizedMessage,
  LocalizedMessageValues
} from '@/@types/common/utils/localized-message';

export type { LocalizedMessage, LocalizedMessageValues };

export function resolveLocalizedMessage(
  t: TFunction,
  message: LocalizedMessage | string | null | undefined
): string {
  if (!message || typeof message === 'string') return message ?? '';
  if (message.key) {
    const translated = t(message.key, message.values);
    if (translated && translated !== message.key) return translated;
  }
  return message.fallback ?? message.key ?? '';
}
