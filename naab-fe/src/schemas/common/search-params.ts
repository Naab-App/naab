import { VERIFICATION_CODE_LENGTH } from '@naab/shared/validation';
import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

type Parser<T> = (value: unknown) => T;
type Shape = Record<string, Parser<unknown>>;
type Value<P> = P extends Parser<infer V> ? V : never;
type Result<S extends Shape> = {
  [K in keyof S as undefined extends Value<S[K]> ? K : never]?: Exclude<
    Value<S[K]>,
    undefined
  >;
} & {
  [K in keyof S as undefined extends Value<S[K]> ? never : K]: Value<S[K]>;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const VERIFICATION_CODE_DIGITS = /^[0-9]+$/;

function searchString(value: unknown): string | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw == null) return undefined;
  if (typeof raw !== 'string')
    throw new Error('Invalid search parameter value');
  const trimmed = raw.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

function optionalMatch(
  test: (value: string) => boolean,
  message: string
): Parser<string | undefined> {
  return (value) => {
    const parsed = searchString(value);
    if (parsed === undefined) return undefined;
    if (!test(parsed)) throw new Error(message);

    return parsed;
  };
}

export function createSearchValidator<S extends Shape>(shape: S) {
  return (search: Record<string, unknown>): Result<S> => {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(shape) as Array<keyof S>) {
      const parsed = shape[key](search[key as string]);
      if (parsed !== undefined) result[key as string] = parsed;
    }

    return result as Result<S>;
  };
}

export const optionalStringSearchParam = searchString;

export const optionalUuidSearchParam = optionalMatch(
  (value) => UUID.test(value),
  'Invalid UUID search parameter'
);

export const optionalStockPageBranchIdSearchParam = optionalMatch(
  (value) => value === ALL_BRANCH_STOCK_SCOPE_VALUE || UUID.test(value),
  'Invalid stock branch search parameter'
);

export const optionalEmailSearchParam = optionalMatch(
  (value) => EMAIL.test(value),
  'Invalid email search parameter'
);

export const optionalIsoDateSearchParam = optionalMatch((value) => {
  const match = ISO_DAY.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}, 'Invalid calendar day search parameter');

export const optionalVerificationCodeSearchParam = optionalMatch(
  (value) =>
    value.length === VERIFICATION_CODE_LENGTH &&
    VERIFICATION_CODE_DIGITS.test(value),
  'Invalid verification code search parameter'
);

export function optionalEnumSearchParam<const T extends string>(
  values: readonly [T, ...T[]]
): Parser<T | undefined> {
  const allowed = new Set<string>(values);

  return optionalMatch(
    (value) => allowed.has(value),
    'Invalid enum search parameter'
  ) as Parser<T | undefined>;
}

export function optionalLiteralSearchParam<const T extends string>(
  literal: T
): Parser<T | undefined> {
  return optionalMatch(
    (value) => value === literal,
    'Invalid literal search parameter'
  ) as Parser<T | undefined>;
}

export function withDefaultSearchParam<T>(
  parser: Parser<T | undefined>,
  defaultValue: T
): Parser<T> {
  return (value) => parser(value) ?? defaultValue;
}
