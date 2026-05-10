import type { Id, TableNames } from '@convex-be/_generated/dataModel';
import type { SystemTableNames } from 'convex/server';

export type AnyConvexTableName = TableNames | SystemTableNames;

export type UnbrandConvexIds<T> = [T] extends [never]
  ? T
  : T extends string & { __tableName: string }
    ? string
    : T extends ReadonlyArray<infer U>
      ? UnbrandConvexIds<U>[]
      : T extends object
        ? { [K in keyof T]: UnbrandConvexIds<T[K]> }
        : T;

const CONVEX_DOCUMENT_ID_RE = /^[0-9a-hjkmnp-tv-z]{31,37}$/i;

export function castConvexArgs<A>(args: UnbrandConvexIds<A>): A {
  return args as A;
}

export function isLikelyConvexDocumentId(value: string): boolean {
  return (
    value.length >= 31 &&
    value.length <= 37 &&
    CONVEX_DOCUMENT_ID_RE.test(value)
  );
}

export class InvalidConvexIdError extends Error {
  constructor(
    public readonly tableName: string,
    public readonly value: string
  ) {
    super(`Invalid Convex document id for table "${tableName}"`);
    this.name = 'InvalidConvexIdError';
  }
}

export function parseConvexId<TableName extends AnyConvexTableName>(
  _tableName: TableName,
  value: string | undefined | null
): Id<TableName> | null {
  if (
    value === undefined ||
    value === null ||
    !isLikelyConvexDocumentId(value)
  ) {
    return null;
  }

  return value as Id<TableName>;
}

export function asConvexId<TableName extends AnyConvexTableName>(
  tableName: TableName,
  value: string
): Id<TableName> {
  if (!isLikelyConvexDocumentId(value)) {
    throw new InvalidConvexIdError(tableName, value);
  }

  return value as Id<TableName>;
}

export function asConvexIdIfPresent<TableName extends AnyConvexTableName>(
  tableName: TableName,
  value: string | undefined | null
): Id<TableName> | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  return asConvexId(tableName, value);
}
