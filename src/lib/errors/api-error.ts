import { getErrorTranslation } from '@/lib/errors/error-mapper';
import type {
  ApiErrorDetails,
  ErrorDetails,
  ExtractedErrorInfo,
  FieldError,
  HttpError
} from '@/lib/errors/types';
import { ConvexError } from 'convex/values';
import type { TFunction } from 'i18next';

function extractFieldFromDetails(
  details: ErrorDetails | undefined
): string | undefined {
  if (!details) return undefined;
  if (details.field) return details.field;
  if (details.issues && details.issues.length > 0) {
    return details.issues[0].field;
  }

  return undefined;
}

function extractFieldErrorsFromDetails(
  details: ErrorDetails | undefined
): FieldError[] {
  if (!details) return [];
  const errors: FieldError[] = [];
  if (details.field) {
    errors.push({ field: details.field, message: '' });
  }
  if (details.issues) {
    for (const issue of details.issues) {
      errors.push({ field: issue.field, message: issue.message || '' });
    }
  }

  return errors;
}

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly endpoint: string | undefined;
  readonly details: ErrorDetails | undefined;
  readonly field: string | undefined;
  readonly fieldErrors: FieldError[];
  readonly originalError: unknown;

  constructor(info: ExtractedErrorInfo, originalError?: unknown) {
    super(info.message || 'An error occurred');
    this.name = 'ApiError';
    this.code = info.code || 'UNKNOWN_ERROR';
    this.status = info.status || 500;
    this.endpoint = info.endpoint;
    this.details = info.details;
    this.field = extractFieldFromDetails(info.details);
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
    let details: ErrorDetails | undefined;
    let fieldErrors: FieldError[] = [];

    if (!error || typeof error !== 'object') {
      return {
        code: 'UNKNOWN_ERROR',
        message: String(error) || 'An error occurred',
        status: 500,
        endpoint: undefined,
        details: undefined,
        fieldErrors: []
      };
    }

    if (error instanceof ConvexError) {
      const data = (error.data ?? null) as {
        code?: unknown;
        details?: ErrorDetails;
        message?: unknown;
      } | null;
      const message =
        typeof data?.message === 'string'
          ? data.message
          : typeof error.message === 'string' && error.message.length > 0
            ? error.message
            : 'An error occurred';

      return {
        code: typeof data?.code === 'string' ? data.code : undefined,
        message,
        status: 400,
        endpoint: undefined,
        details: data?.details,
        fieldErrors: extractFieldErrorsFromDetails(data?.details)
      };
    }

    const httpError = error as HttpError & {
      response?: { data?: unknown; status?: number };
      error?: { code?: string; message?: string; details?: ErrorDetails };
    };

    let endpoint: string | undefined = httpError.endpoint;
    status = httpError.status ?? httpError.response?.status;

    if (
      httpError.response?.data &&
      typeof httpError.response.data === 'object'
    ) {
      const data = httpError.response.data as ApiErrorDetails & {
        path?: string;
      };
      if (data.error) {
        code = data.error.code;
        message = data.error.message;
        details = data.error.details;
        status = status ?? data.error.status;
      }
      if (data.path) {
        endpoint = endpoint ?? data.path;
      }
    }

    if (!code && httpError.code) {
      code = httpError.code;
    }

    if (!message && httpError.message) {
      message = httpError.message;
      try {
        const parsed = JSON.parse(message) as {
          error?: { code?: string; message?: string; details?: ErrorDetails };
          path?: string;
        };
        if (parsed.error?.code) code = code ?? parsed.error.code;
        if (parsed.error?.message) message = parsed.error.message;
        if (parsed.error?.details) details = details ?? parsed.error.details;
        if (parsed.path) endpoint = endpoint ?? parsed.path;
      } catch {
        void 0;
      }
    }

    fieldErrors = extractFieldErrorsFromDetails(details);

    return {
      code,
      message,
      status,
      endpoint,
      details,
      fieldErrors
    };
  }

  getCode(): string {
    return this.code;
  }

  getStatus(): number {
    return this.status;
  }

  getEndpoint(): string | undefined {
    return this.endpoint;
  }

  getField(): string | undefined {
    return this.field;
  }

  getDetails(): ErrorDetails | undefined {
    return this.details;
  }

  getMessage(t?: TFunction): string {
    if (t) {
      return getErrorTranslation(t, this.code);
    }

    return this.message;
  }

  hasField(): boolean {
    return this.field !== undefined;
  }

  hasFieldErrors(): boolean {
    return this.fieldErrors.length > 0 || this.field !== undefined;
  }

  isCode(code: string): boolean {
    return this.code === code;
  }

  isStatus(status: number): boolean {
    return this.status === status;
  }

  isDuplicateError(): boolean {
    return this.code.startsWith('DUPLICATE_') || this.code === 'CONFLICT';
  }

  isValidationError(): boolean {
    return this.code === 'VALIDATION_ERROR' || this.code === 'BAD_REQUEST';
  }

  isAuthError(): boolean {
    return this.code === 'UNAUTHORIZED' || this.code === 'SESSION_EXPIRED';
  }

  isForbiddenError(): boolean {
    return (
      this.code === 'FORBIDDEN' || this.code === 'INSUFFICIENT_PERMISSIONS'
    );
  }

  isNotFoundError(): boolean {
    return this.code === 'NOT_FOUND' || this.code.endsWith('_NOT_FOUND');
  }

  isServerError(): boolean {
    return (
      this.code === 'INTERNAL_SERVER_ERROR' ||
      this.code === 'SERVICE_UNAVAILABLE'
    );
  }
}
