import { v, type Validator } from 'convex/values';

type LiteralValue = string | number | bigint | boolean;
type LiteralTuple<T extends LiteralValue> = [
  ReturnType<typeof v.literal<T>>,
  ReturnType<typeof v.literal<T>>,
  ...ReturnType<typeof v.literal<T>>[]
];

export function literalUnion<
  const TValues extends readonly [LiteralValue, LiteralValue, ...LiteralValue[]]
>(values: TValues): Validator<TValues[number], 'required', never> {
  const literals = values.map((value) =>
    v.literal(value)
  ) as unknown as LiteralTuple<TValues[number]>;

  return v.union(...literals) as Validator<TValues[number], 'required', never>;
}

export const sortOrderValidator = literalUnion(['asc', 'desc'] as const);
