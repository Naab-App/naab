import type { ERROR_CODES } from './constants';

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export interface ApiErrorDetails {
  success: false;
  error: {
    message: string;
    code: string;
    status: number;
    details?: ValidationErrorDetails | unknown;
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

export type ErrorDisplayMode = 'toast' | 'inline' | 'form' | 'silent';

export interface HandleErrorOptions {
  mode?: ErrorDisplayMode;
  fallbackMessage?: string;
  fieldMap?: Record<string, string>;
  endpoint?: string;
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
  details: unknown;
  fieldErrors: FieldError[];
}
