import type { LocalizedMessageValues } from '@/utils/common/localized-message';

export interface LocalizedFormErrorOptions {
  i18nKey?: string;
  i18nValues?: LocalizedMessageValues;
  message: string;
  type?: string;
}
