import { v, type Validator } from 'convex/values';

type Literal = string | number | boolean;

export function literalUnion<
  const T extends readonly [Literal, Literal, ...Literal[]]
>(values: T): Validator<T[number], 'required', never> {
  return v.union(
    ...values.map((value) => v.literal(value))
  ) as Validator<T[number], 'required', never>;
}

export const sortOrderValidator = v.union(
  v.literal('asc'),
  v.literal('desc')
);

export const nullableStringValidator = v.union(v.string(), v.null());

export const clinicMemberStatusValidator = v.optional(
  v.union(v.literal('pending'), v.literal('active'))
);

export const invitationStatusValidator = literalUnion([
  'pending',
  'accepted',
  'declined',
  'expired',
  'revoked',
] as const);

export const memberPermissionEffectValidator = v.union(
  v.literal('grant'),
  v.literal('revoke')
);

export const financialCounterScopeValidator = v.union(
  v.literal('clinic'),
  v.literal('dentist')
);
