import { AppError, ERROR_CODES } from "../../errors";

export function fail(_message: string): never {
  throw new AppError(ERROR_CODES.AI_TOOL_ARGS_INVALID);
}

export function asObject(value: unknown): Record<string, unknown> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    fail("Expected an object");
  }
  return value as Record<string, unknown>;
}

export function asString(
  value: unknown,
  field: string,
  options?: { minLength?: number; maxLength?: number },
): string {
  if (typeof value !== "string") fail(`${field} must be a string`);
  const trimmed = (value as string).trim();
  if (options?.minLength !== undefined && trimmed.length < options.minLength) {
    fail(`${field} too short`);
  }
  if (options?.maxLength !== undefined && trimmed.length > options.maxLength) {
    fail(`${field} too long`);
  }
  return trimmed;
}

export function asOptionalString(
  value: unknown,
  field: string,
  options?: { maxLength?: number },
): string | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return asString(value, field, options);
}

export function asNumber(
  value: unknown,
  field: string,
  options?: {
    min?: number;
    max?: number;
    integer?: boolean;
    /** When true, out-of-range numbers are clamped instead of rejected. */
    clamp?: boolean;
  },
): number {
  let n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) fail(`${field} must be a number`);
  if (options?.integer) n = Math.trunc(n);
  if (options?.clamp) {
    if (options.min !== undefined && n < options.min) n = options.min;
    if (options.max !== undefined && n > options.max) n = options.max;
  } else {
    if (options?.min !== undefined && n < options.min) fail(`${field} too small`);
    if (options?.max !== undefined && n > options.max) fail(`${field} too large`);
  }
  return n;
}

export function asOptionalNumber(
  value: unknown,
  field: string,
  options?: { min?: number; max?: number; integer?: boolean; clamp?: boolean },
): number | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return asNumber(value, field, options);
}

export function asBoolean(value: unknown, field: string): boolean {
  if (typeof value !== "boolean") fail(`${field} must be a boolean`);
  return value as boolean;
}

export function asOptionalBoolean(
  value: unknown,
  _field: string,
): boolean | undefined {
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "boolean") return undefined;
  return value;
}

export function asEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    fail(`${field} must be one of ${allowed.join(", ")}`);
  }
  return value as T;
}

export function asOptionalEnum<T extends string>(
  value: unknown,
  field: string,
  allowed: readonly T[],
): T | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return asEnum(value, field, allowed);
}

/**
 * Convex IDs are strings. We validate format loosely (non-empty) and rely on
 * downstream `ctx.db.get` to reject unknown ids.
 */
export function asConvexId<TableName extends string>(
  value: unknown,
  field: string,
): string & { __table?: TableName } {
  const id = asString(value, field, { minLength: 1, maxLength: 256 });
  return id as string & { __table?: TableName };
}

export function asOptionalConvexId<TableName extends string>(
  value: unknown,
  field: string,
): (string & { __table?: TableName }) | undefined {
  if (value === undefined || value === null || value === "") return undefined;
  return asConvexId<TableName>(value, field);
}
