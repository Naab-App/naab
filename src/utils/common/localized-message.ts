import type { LocalizedMessage } from '@/@types/common/utils/localized-message';
import type { TFunction } from 'i18next';

export type {
  LocalizedMessage,
  LocalizedMessageValues
} from '@/@types/common/utils/localized-message';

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
