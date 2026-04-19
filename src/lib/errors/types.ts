import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

export interface FieldErrorInfo {
  field: string;
  message?: string;
  value?: unknown;
}

export interface ErrorDetails {
  field?: string;
  fields?: FieldErrorInfo[];
  issues?: Array<{
    field: string;
    message?: string;
  }>;
  [key: string]: unknown;
}

export interface ApiErrorDetails {
  success: false;
  error: {
    message: string;
    code: string;
    status: number;
    details?: ErrorDetails;
    stack?: string;
  };
  timestamp: string;
  path: string;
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

export interface FieldError {
  field: string;
  message: string;
}

export interface HttpError extends Error {
  response?: {
    status: number;
    statusText: string;
    data: unknown;
  };
  status?: number;
  code?: string;
  endpoint?: string;
}

export interface ExtractedErrorInfo {
  code: string | undefined;
  message: string | undefined;
  status: number | undefined;
  endpoint: string | undefined;
  details: ErrorDetails | undefined;
  fieldErrors: FieldError[];
}
