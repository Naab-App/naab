type QueryParamValue = string | number | boolean | null | undefined;

type EncodedParams<T extends Record<string, QueryParamValue>> = {
  [K in keyof T]: T[K] extends boolean
    ? 'true' | 'false' | undefined
    : T[K] extends boolean | undefined
      ? 'true' | 'false' | undefined
      : T[K] extends boolean | null | undefined
        ? 'true' | 'false' | undefined
        : T[K];
};

export function encodeQueryParams<T extends Record<string, QueryParamValue>>(
  params: T
): EncodedParams<T> {
  const encoded = {} as Record<string, unknown>;

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null) {
      encoded[key] = undefined;
      continue;
    }

    if (typeof value === 'boolean') {
      encoded[key] = value ? 'true' : 'false';
      continue;
    }

    encoded[key] = value;
  }

  return encoded as EncodedParams<T>;
}

export function encodeBooleanParam(
  value: boolean | undefined | null
): 'true' | 'false' | undefined {
  if (value === undefined || value === null) return undefined;

  return value ? 'true' : 'false';
}
