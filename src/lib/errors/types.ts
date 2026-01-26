import type { FieldValues, Path, UseFormReturn } from 'react-hook-form';

import type { ERROR_CODES } from './constants';

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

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

export interface ApiErrorResponse {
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

export interface ValidationErrorDetails {
  issues?: Array<{
    path: string[];
    message: string;
    code: string;
  }>;
  field?: string;
  reason?: string;
}

export interface ZodValidationIssue {
  code: string;
  expected?: string;
  received?: string;
  path: (string | number)[];
  message: string;
}

export interface ZodErrorDetails {
  name: 'ZodError';
  issues: ZodValidationIssue[];
}

export type ErrorDisplayMode = 'toast' | 'form' | 'silent';

export interface HandleErrorOptions<
  TFieldValues extends FieldValues = FieldValues
> {
  mode?: ErrorDisplayMode;
  form?: UseFormReturn<TFieldValues>;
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

export interface ParsedApiError {
  code: string;
  message: string;
  status: number;
  field?: string;
  fieldErrors: FieldError[];
  translatedMessage: string;
}
