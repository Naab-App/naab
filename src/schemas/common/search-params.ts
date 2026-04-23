import { z } from 'zod';

function emptyStringToUndefined(value: unknown) {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }

  return value;
}

function trimStringSearchParam(value: unknown) {
  if (typeof value === 'string') {
    const trimmed = value.trim();

    return trimmed === '' ? undefined : trimmed;
  }

  return value;
}

export const optionalStringSearchParam = z.preprocess(
  emptyStringToUndefined,
  z.string().optional()
);

export const optionalUuidSearchParam = z.preprocess(
  emptyStringToUndefined,
  z.string().uuid().optional()
);

export const optionalEmailSearchParam = z.preprocess(
  trimStringSearchParam,
  z.string().email().optional()
);

export function optionalEnumSearchParam<const T extends string>(
  values: readonly [T, ...T[]]
) {
  return z.preprocess(emptyStringToUndefined, z.enum(values).optional());
}

export function optionalLiteralSearchParam<const T extends string>(value: T) {
  return z.preprocess(emptyStringToUndefined, z.literal(value).optional());
}
