import type { ErrorDetails } from '@/lib/errors/types';
import { ConvexError } from 'convex/values';

function readField(details: ErrorDetails | undefined): string | undefined {
  return details?.field ?? details?.issues?.[0]?.field;
}

function objectRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function readDetails(value: unknown): ErrorDetails | undefined {
  const record = objectRecord(value);

  return record ? (record as ErrorDetails) : undefined;
}

function readString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

export class AppError extends Error {
  readonly code: string;
  readonly field: string | undefined;

  private constructor(args: {
    code?: string;
    details?: ErrorDetails;
    message?: string;
  }) {
    super(args.message || 'An error occurred');
    this.name = 'AppError';
    this.code = args.code || 'UNKNOWN_ERROR';
    this.field = readField(args.details);
  }

  static from(error: unknown): AppError {
    if (!error || typeof error !== 'object') {
      return new AppError({
        code: 'UNKNOWN_ERROR',
        message: String(error) || 'An error occurred'
      });
    }

    if (error instanceof ConvexError) {
      const data = objectRecord(error.data);

      return new AppError({
        code: readString(data?.code) ?? readString(error.data),
        details: readDetails(data?.details),
        message: readString(data?.message) ?? error.message
      });
    }

    const errorRecord = error as Error & Record<string, unknown>;
    const data = objectRecord(errorRecord.data);

    return new AppError({
      code:
        readString(data?.code) ??
        readString(errorRecord.data) ??
        readString(errorRecord.code),
      details:
        readDetails(data?.details) ?? readDetails(errorRecord.details),
      message: readString(data?.message) ?? readString(errorRecord.message)
    });
  }

  getCode(): string {
    return this.code;
  }

  getField(): string | undefined {
    return this.field;
  }

  isCode(code: string): boolean {
    return this.code === code;
  }
}
