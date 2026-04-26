import type { Id, TableNames } from '@convex-be/_generated/dataModel';
import type { SystemTableNames } from 'convex/server';

/**
 * Single boundary for strings that must become `Id<TableName>`:
 * - use {@link isLikelyConvexDocumentId} in route `beforeLoad` then `value as Id<...>` in the page/hook, or
 * - use {@link asConvexId} / {@link parseConvexId} at any other untrusted edge (imperative client, external input).
 *
 * Shape matches Convex v6 document IDs (Crockford base32; typical length 31–37). Table membership is still enforced by the backend.
 */
export type AnyConvexTableName = TableNames | SystemTableNames;

/** Convex document id string shape (Crockford base32 subset). */
const CONVEX_DOCUMENT_ID_RE = /^[0-9a-hjkmnp-tv-z]{31,37}$/i;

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

/**
 * @throws {InvalidConvexIdError} if the string does not look like a Convex document id
 */
export function asConvexId<TableName extends AnyConvexTableName>(
  tableName: TableName,
  value: string
): Id<TableName> {
  if (!isLikelyConvexDocumentId(value)) {
    throw new InvalidConvexIdError(tableName, value);
  }

  return value as Id<TableName>;
}

/**
 * Returns `undefined` for null, undefined, or empty string. Otherwise same as {@link asConvexId}.
 */
export function asConvexIdIfPresent<TableName extends AnyConvexTableName>(
  tableName: TableName,
  value: string | undefined | null
): Id<TableName> | undefined {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  return asConvexId(tableName, value);
}
