import type { TFunction } from 'i18next';

import { DEFAULT_ERROR_MESSAGE, ERROR_CODE_TO_I18N_KEY } from './constants';

export function getErrorCodeTranslation(t: TFunction, code: string): string {
  const i18nKey = ERROR_CODE_TO_I18N_KEY[code];
  if (i18nKey) {
    const translated = t(i18nKey, { defaultValue: '' });
    if (translated && translated !== i18nKey) {
      return translated;
    }
  }
  return t(DEFAULT_ERROR_MESSAGE);
}

export function getErrorTranslation(
  t: TFunction,
  code: string | undefined
): string {
  if (code) {
    return getErrorCodeTranslation(t, code);
  }
  return t(DEFAULT_ERROR_MESSAGE);
}
