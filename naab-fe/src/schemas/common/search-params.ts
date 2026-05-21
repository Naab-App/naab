import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

type SearchParamParser<T> = (value: unknown) => T;
type SearchValidatorShape = Record<string, SearchParamParser<unknown>>;
type ParserValue<T> = T extends SearchParamParser<infer Value> ? Value : never;

type SearchValidatorResult<T extends SearchValidatorShape> = {
  [K in keyof T as undefined extends ParserValue<T[K]> ? K : never]?: Exclude<
    ParserValue<T[K]>,
    undefined
  >;
} & {
  [K in keyof T as undefined extends ParserValue<T[K]>
    ? never
    : K]: ParserValue<T[K]>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getSearchString(value: unknown): string | undefined {
  const resolved = Array.isArray(value) ? value[0] : value;
  if (resolved == null) return undefined;
  if (typeof resolved !== 'string')
    throw new Error('Invalid search parameter value');
  const trimmed = resolved.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

function parseOptionalString(
  value: unknown,
  validate: (parsed: string) => boolean,
  errorMessage: string
): string | undefined {
  const parsed = getSearchString(value);
  if (parsed === undefined) return undefined;
  if (!validate(parsed)) throw new Error(errorMessage);

  return parsed;
}

export function createSearchValidator<T extends SearchValidatorShape>(
  shape: T
) {
  return (search: Record<string, unknown>): SearchValidatorResult<T> => {
    const result: Record<string, unknown> = {};
    for (const key of Object.keys(shape) as Array<keyof T>) {
      const parsed = shape[key](search[key as string]);
      if (parsed !== undefined) result[key as string] = parsed;
    }

    return result as SearchValidatorResult<T>;
  };
}

export const optionalStringSearchParam: SearchParamParser<string | undefined> =
  getSearchString;

export const optionalUuidSearchParam: SearchParamParser<string | undefined> = (
  value
) =>
  parseOptionalString(
    value,
    (v) => uuidPattern.test(v),
    'Invalid UUID search parameter'
  );

export const optionalStockPageBranchIdSearchParam: SearchParamParser<
  string | undefined
> = (value) =>
  parseOptionalString(
    value,
    (v) => v === ALL_BRANCH_STOCK_SCOPE_VALUE || uuidPattern.test(v),
    'Invalid stock branch search parameter'
  );

export const optionalEmailSearchParam: SearchParamParser<string | undefined> = (
  value
) =>
  parseOptionalString(
    value,
    (v) => emailPattern.test(v),
    'Invalid email search parameter'
  );

export function optionalEnumSearchParam<const T extends string>(
  values: readonly [T, ...T[]]
): SearchParamParser<T | undefined> {
  const allowed = new Set<string>(values);

  return (value) => {
    const parsed = getSearchString(value);
    if (parsed === undefined) return undefined;
    if (!allowed.has(parsed)) throw new Error('Invalid enum search parameter');

    return parsed as T;
  };
}

export function optionalLiteralSearchParam<const T extends string>(
  literal: T
): SearchParamParser<T | undefined> {
  return (value) => {
    const parsed = getSearchString(value);
    if (parsed === undefined) return undefined;
    if (parsed !== literal) throw new Error('Invalid literal search parameter');

    return literal;
  };
}

export function withDefaultSearchParam<T>(
  parser: SearchParamParser<T | undefined>,
  defaultValue: T
): SearchParamParser<T> {
  return (value) => parser(value) ?? defaultValue;
}
