import type { LocalizedMessageValues } from '@/utils/common/localized-message';

export interface ApiErrorMessageMetadata {
  i18nKey?: string;
  i18nValues?: LocalizedMessageValues;
  message: string;
}
