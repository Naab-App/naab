import { z } from 'zod';

const optionalTrimmedSearchString = z
  .string()
  .trim()
  .transform((value) => (value === '' ? undefined : value))
  .optional();

export const optionalStringSearchParam = optionalTrimmedSearchString;

export const optionalUuidSearchParam = optionalTrimmedSearchString.pipe(
  z.string().uuid().optional()
);

export const optionalEmailSearchParam = optionalTrimmedSearchString.pipe(
  z.string().email().optional()
);

export function optionalEnumSearchParam<const T extends string>(
  values: readonly [T, ...T[]]
) {
  return optionalTrimmedSearchString.pipe(z.enum(values).optional());
}

export function optionalLiteralSearchParam<const T extends string>(value: T) {
  return optionalTrimmedSearchString.pipe(z.literal(value).optional());
}
