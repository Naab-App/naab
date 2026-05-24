import type { GenericActionCtxWithAuthConfig } from '@convex-dev/auth/server';
import type { Value } from 'convex/values';
import type { DataModel } from '../../_generated/dataModel';

export type AuthProviderParams = Partial<Record<string, Value | undefined>>;
export type AuthorizeCtx = GenericActionCtxWithAuthConfig<DataModel>;
export function readAuthStringParam(
  params: AuthProviderParams,
  key: string
): string | undefined {
  const value = params[key];

  return typeof value === 'string' ? value : undefined;
}
