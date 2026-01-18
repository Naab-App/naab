import type { TFunction } from 'i18next';

import { getErrorTranslation } from './error-mapper';
import type {
  ApiErrorDetails,
  ExtractedErrorInfo,
  FieldError,
  HttpError,
  ValidationErrorDetails,
  ZodErrorDetails
} from './types';

function isZodError(details: unknown): details is ZodErrorDetails {
  return (
    details !== null &&
    typeof details === 'object' &&
    'name' in details &&
    details.name === 'ZodError' &&
    'issues' in details &&
    Array.isArray(details.issues)
  );
}

function isValidationErrorDetails(
  details: unknown
): details is ValidationErrorDetails {
  if (details === null || typeof details !== 'object') return false;
  const d = details as Record<string, unknown>;
  return (
    ('issues' in d && Array.isArray(d.issues)) ||
    ('field' in d && typeof d.field === 'string')
  );
}

function extractFieldErrorsFromZod(details: ZodErrorDetails): FieldError[] {
  return details.issues.map((issue) => ({
    field: issue.path.join('.'),
    message: issue.message
  }));
}

function extractFieldErrorsFromValidation(
  details: ValidationErrorDetails
): FieldError[] {
  const errors: FieldError[] = [];
  if (details.issues) {
    for (const issue of details.issues) {
      errors.push({
        field: issue.path.join('.'),
        message: issue.message
      });
    }
  }
  if (details.field) {
    errors.push({
      field: details.field,
      message: details.reason || 'Validation error'
    });
  }
  return errors;
}

export class ApiError extends Error {
  readonly code: string | undefined;
  readonly status: number | undefined;
  readonly endpoint: string | undefined;
  readonly details: unknown;
  readonly fieldErrors: FieldError[];
  readonly originalError: unknown;
  readonly timestamp: string | undefined;
  readonly path: string | undefined;

  constructor(info: ExtractedErrorInfo, originalError?: unknown) {
    super(info.message || 'An error occurred');
    this.name = 'ApiError';
    this.code = info.code;
    this.status = info.status;
    this.endpoint = info.endpoint;
    this.details = info.details;
    this.fieldErrors = info.fieldErrors;
    this.originalError = originalError;
  }

  static from(error: unknown): ApiError {
    const info = ApiError.extractErrorInfo(error);
    return new ApiError(info, error);
  }

  private static extractErrorInfo(error: unknown): ExtractedErrorInfo {
    let code: string | undefined;
    let message: string | undefined;
    let status: number | undefined;
    let endpoint: string | undefined;
    let details: unknown;
    let fieldErrors: FieldError[] = [];

    if (!error || typeof error !== 'object') {
      return {
        code: undefined,
        message: String(error) || 'An error occurred',
        status: undefined,
        endpoint: undefined,
        details: undefined,
        fieldErrors: []
      };
    }

    const httpError = error as HttpError & {
      response?: { data?: unknown; status?: number };
      error?: { code?: string; message?: string; details?: unknown };
    };

    status = httpError.status ?? httpError.response?.status;
    endpoint = httpError.endpoint;

    if (httpError.response?.data && typeof httpError.response.data === 'object') {
      const data = httpError.response.data as ApiErrorDetails;
      if (data.error) {
        code = data.error.code;
        message = data.error.message;
        details = data.error.details;
        status = status ?? data.error.status;
      }
    }

    if (!code && httpError.code) {
      code = httpError.code;
    }

    if (!message && httpError.message) {
      message = httpError.message;
      try {
        const parsed = JSON.parse(message);
        if (parsed.error?.code) code = code ?? parsed.error.code;
        if (parsed.error?.message) message = parsed.error.message;
        if (parsed.error?.details) details = details ?? parsed.error.details;
      } catch {
        // Not JSON, use original message
      }
    }

    if (details) {
      if (isZodError(details)) {
        fieldErrors = extractFieldErrorsFromZod(details);
      } else if (isValidationErrorDetails(details)) {
        fieldErrors = extractFieldErrorsFromValidation(details);
      }
    }

    return {
      code,
      message,
      status,
      endpoint,
      details,
      fieldErrors
    };
  }

  getCode(): string | undefined {
    return this.code;
  }

  getStatus(): number | undefined {
    return this.status;
  }

  getEndpoint(): string | undefined {
    return this.endpoint;
  }

  getDetails(): unknown {
    return this.details;
  }

  getMessage(t?: TFunction): string {
    if (t) {
      return getErrorTranslation(t, this.code, this.status, this.endpoint);
    }
    return this.message;
  }

  getFieldErrors(fieldMap?: Record<string, string>): Record<string, string> {
    const errors: Record<string, string> = {};
    for (const { field, message } of this.fieldErrors) {
      const mappedField = fieldMap?.[field] ?? field;
      errors[mappedField] = message;
    }
    return errors;
  }

  hasFieldErrors(): boolean {
    return this.fieldErrors.length > 0;
  }

  isCode(code: string): boolean {
    return this.code === code;
  }

  isStatus(status: number): boolean {
    return this.status === status;
  }

  isValidationError(): boolean {
    return this.code === 'VALIDATION_ERROR' || this.hasFieldErrors();
  }

  isAuthError(): boolean {
    return this.status === 401 || this.code === 'UNAUTHORIZED';
  }

  isForbiddenError(): boolean {
    return this.status === 403 || this.code === 'FORBIDDEN';
  }

  isNotFoundError(): boolean {
    return this.status === 404 || this.code === 'NOT_FOUND';
  }

  isConflictError(): boolean {
    return this.status === 409 || this.code === 'CONFLICT';
  }

  isRateLimitError(): boolean {
    return this.status === 429 || this.code === 'TOO_MANY_REQUESTS';
  }

  isServerError(): boolean {
    return (this.status !== undefined && this.status >= 500) || 
           this.code === 'INTERNAL_SERVER_ERROR';
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
