import { ALL_BRANCH_STOCK_SCOPE_VALUE } from '@/stores/stock-branch-scope';

type SearchParamParser<T> = (value: unknown) => T;
type SearchValidatorShape = Record<string, SearchParamParser<unknown>>;
type ParserValue<T> = T extends SearchParamParser<infer Value> ? Value : never;
type OptionalSearchKeys<T extends SearchValidatorShape> = {
  [K in keyof T]: undefined extends ParserValue<T[K]> ? K : never;
}[keyof T];
type RequiredSearchKeys<T extends SearchValidatorShape> = Exclude<
  keyof T,
  OptionalSearchKeys<T>
>;

type SearchValidatorResult<T extends SearchValidatorShape> = {
  [K in OptionalSearchKeys<T>]?: Exclude<ParserValue<T[K]>, undefined>;
} & {
  [K in RequiredSearchKeys<T>]: ParserValue<T[K]>;
};

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getSearchString(value: unknown): string | undefined {
  const resolvedValue = Array.isArray(value) ? value[0] : value;

  if (resolvedValue == null) {
    return undefined;
  }

  if (typeof resolvedValue !== 'string') {
    throw new Error('Invalid search parameter value');
  }

  const trimmed = resolvedValue.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

export function createSearchValidator<T extends SearchValidatorShape>(
  shape: T
) {
  return (search: Record<string, unknown>): SearchValidatorResult<T> => {
    const result: Record<string, unknown> = {};

    for (const key of Object.keys(shape) as Array<keyof T>) {
      const parsedValue = shape[key](search[key as string]);
      if (parsedValue !== undefined) {
        result[key as string] = parsedValue;
      }
    }

    return result as SearchValidatorResult<T>;
  };
}

export const optionalStringSearchParam: SearchParamParser<string | undefined> =
  getSearchString;

export const optionalUuidSearchParam: SearchParamParser<string | undefined> = (
  value
) => {
  const parsedValue = getSearchString(value);
  if (parsedValue === undefined) {
    return undefined;
  }
  if (!uuidPattern.test(parsedValue)) {
    throw new Error('Invalid UUID search parameter');
  }

  return parsedValue;
};

export const optionalStockPageBranchIdSearchParam: SearchParamParser<
  string | undefined
> = (value) => {
  const parsedValue = getSearchString(value);
  if (parsedValue === undefined) {
    return undefined;
  }
  if (parsedValue === ALL_BRANCH_STOCK_SCOPE_VALUE) {
    return parsedValue;
  }
  if (!uuidPattern.test(parsedValue)) {
    throw new Error('Invalid stock branch search parameter');
  }

  return parsedValue;
};

export const optionalEmailSearchParam: SearchParamParser<string | undefined> = (
  value
) => {
  const parsedValue = getSearchString(value);
  if (parsedValue === undefined) {
    return undefined;
  }
  if (!emailPattern.test(parsedValue)) {
    throw new Error('Invalid email search parameter');
  }

  return parsedValue;
};

export function optionalEnumSearchParam<const T extends string>(
  values: readonly [T, ...T[]]
): SearchParamParser<T | undefined> {
  const allowedValues = new Set<string>(values);

  return (value) => {
    const parsedValue = getSearchString(value);
    if (parsedValue === undefined) {
      return undefined;
    }
    if (!allowedValues.has(parsedValue)) {
      throw new Error('Invalid enum search parameter');
    }

    return parsedValue as T;
  };
}

export function optionalLiteralSearchParam<const T extends string>(
  value: T
): SearchParamParser<T | undefined> {
  return (input) => {
    const parsedValue = getSearchString(input);
    if (parsedValue === undefined) {
      return undefined;
    }
    if (parsedValue !== value) {
      throw new Error('Invalid literal search parameter');
    }

    return value;
  };
}

export function withDefaultSearchParam<T>(
  parser: SearchParamParser<T | undefined>,
  defaultValue: T
): SearchParamParser<T> {
  return (value) => parser(value) ?? defaultValue;
}
