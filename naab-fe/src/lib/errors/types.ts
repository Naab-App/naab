import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';
import type { LocalizedMessageValues } from '@/utils/common/localized-message';

export interface AppErrorMessageMetadata {
  i18nKey?: string;
  i18nValues?: LocalizedMessageValues;
  message: string;
}

export interface ErrorDetails {
  field?: string;
  issues?: Array<{
    field: string;
    message?: string;
  }>;
  [key: string]: unknown;
}

export type ErrorDisplayMode = 'toast' | 'form' | 'silent';

export interface HandleErrorOptions<
  TFieldValues extends FieldValues = FieldValues,
  TTransformedValues extends FieldValues = TFieldValues
> {
  mode?: ErrorDisplayMode;
  form?: UseFormReturn<TFieldValues, unknown, TTransformedValues>;
  fieldMap?: Record<string, Path<TFieldValues>>;
  showToastOnFormError?: boolean;
}
