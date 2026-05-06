import { type Validator } from 'convex/values';
type LiteralValue = string | number | bigint | boolean;
export declare function literalUnion<const TValues extends readonly [LiteralValue, LiteralValue, ...LiteralValue[]]>(values: TValues): Validator<TValues[number], 'required', never>;
export declare const sortOrderValidator: Validator<"asc" | "desc", "required", never>;
export {};
