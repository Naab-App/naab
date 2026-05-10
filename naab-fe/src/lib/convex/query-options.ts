import {
  type AnyConvexTableName,
  type UnbrandConvexIds,
  asConvexId,
  asConvexIdIfPresent
} from '@/lib/convex/ids';
import type { api } from '@convex-be/_generated/api';
import { convexQuery } from '@convex-dev/react-query';
import type {
  FunctionArgs,
  FunctionReference,
  FunctionReturnType
} from 'convex/server';

type QueryReference = FunctionReference<'query'>;
type CanonicalList = FunctionReturnType<typeof api.patients.list>;

export type ConvexListMeta = CanonicalList['meta'];

export interface ConvexQueryHookOptions {
  enabled?: boolean;
  staleWhileRevalidate?: boolean;
}

export interface PaginatedResponse<TData> {
  data: TData[];
  meta: ConvexListMeta;
}

type QueryOptions<Query extends QueryReference> = ReturnType<
  typeof convexQuery<Query>
>;
interface ConvexQueryFactory<
  Query extends QueryReference,
  Params extends object | string
> {
  (params?: Params, enabled?: boolean): QueryOptions<Query>;
  args(params?: Params): FunctionArgs<Query>;
}
interface ConvexIdQueryFactory<Query extends QueryReference> {
  (id: string, enabled?: boolean): QueryOptions<Query>;
  args(id: string): FunctionArgs<Query>;
}
type IdFieldMap<Args extends object> = Partial<
  Record<Extract<keyof Args, string>, AnyConvexTableName>
>;

interface ConvexQueryFactoryOptions<
  Query extends QueryReference,
  Params extends object | string
> {
  ids?: Params extends object ? IdFieldMap<Params> : never;
  mapArgs?: (params: Params | undefined) => FunctionArgs<Query>;
}

export function toConvexQueryArgs<
  ConvexArgs extends object,
  Params extends object = Extract<UnbrandConvexIds<ConvexArgs>, object>
>(params?: Params, ids?: IdFieldMap<Params>): ConvexArgs {
  const args = { ...(params ?? {}) } as Record<string, unknown>;

  if (ids) {
    const idEntries = Object.entries(ids) as Array<
      [string, AnyConvexTableName]
    >;

    for (const [field, tableName] of idEntries) {
      args[field] = asConvexIdIfPresent(
        tableName,
        args[field] as string | null | undefined
      );
    }
  }

  return args as ConvexArgs;
}

export function convexQueryOptions<Query extends QueryReference>(
  query: Query,
  args: FunctionArgs<Query> | 'skip'
): QueryOptions<Query> {
  return convexQuery(query, args as never) as QueryOptions<Query>;
}

export function makeConvexQuery<
  Query extends QueryReference,
  Params extends object | string = UnbrandConvexIds<FunctionArgs<Query>>
>(
  query: Query,
  options: ConvexQueryFactoryOptions<Query, Params> = {}
): ConvexQueryFactory<Query, Params> {
  const args = (params?: Params): FunctionArgs<Query> =>
    options.mapArgs
      ? options.mapArgs(params)
      : toConvexQueryArgs<FunctionArgs<Query>, Extract<Params, object>>(
          params as Extract<Params, object> | undefined,
          options.ids
        );

  const queryOptions = (
    params?: Params,
    enabled = true
  ): QueryOptions<Query> => {
    if (!enabled) {
      return convexQueryOptions(query, 'skip');
    }

    return convexQueryOptions(query, args(params));
  };

  return Object.assign(queryOptions, { args });
}

export function makeConvexIdQuery<
  Query extends QueryReference,
  Key extends Extract<keyof FunctionArgs<Query>, string>
>(
  query: Query,
  key: Key,
  tableName: AnyConvexTableName
): ConvexIdQueryFactory<Query> {
  return makeConvexQuery<Query, string>(query, {
    mapArgs: (id) =>
      ({
        [key]: asConvexId(tableName, id ?? '')
      }) as FunctionArgs<Query>
  }) as ConvexIdQueryFactory<Query>;
}
