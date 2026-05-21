import { normalizeSearchText } from "./search-text";

export { normalizeSearchText, searchTextIncludes } from "./search-text";

export const DEFAULT_LIST_PAGE_SIZE = 10;
export const DEFAULT_LIST_MAX_LIMIT = 100;

export type SortOrder = "asc" | "desc";

export interface ListMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface BackendFilterRule {
  kind: "rule";
  field: string;
  operator: string;
  value?: unknown;
}

export interface BackendFilterGroup {
  kind: "group";
  op: "and" | "or";
  children: BackendFilterNode[];
}

export type BackendFilterNode = BackendFilterRule | BackendFilterGroup;

export function isDefined<T>(value: T): value is NonNullable<T> {
  return value !== null && value !== undefined;
}

export function clampPage(page: number | undefined): number {
  if (typeof page !== "number" || !Number.isFinite(page)) {
    return 1;
  }

  return Math.max(1, Math.trunc(page));
}

export function clampLimit(
  limit: number | undefined,
  defaultLimit: number,
  maxLimit = 100,
): number {
  if (typeof limit !== "number" || !Number.isFinite(limit)) {
    return defaultLimit;
  }

  return Math.min(Math.max(1, Math.trunc(limit)), maxLimit);
}

export function buildMeta(
  total: number,
  page: number,
  limit: number,
): ListMeta {
  const totalPages = Math.max(Math.ceil(total / limit), 1);

  return {
    total,
    page,
    limit,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function compareStrings(
  left: string,
  right: string,
  sortOrder: SortOrder,
): number {
  const comparison = left.localeCompare(right, undefined, {
    sensitivity: "base",
  });

  return sortOrder === "asc" ? comparison : -comparison;
}

export function parseNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export function normalizeString(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const normalized = normalizeSearchText(value);
  return normalized.length > 0 ? normalized : "";
}

function parseBoolean(value: unknown): boolean | null {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    if (value === "true") {
      return true;
    }
    if (value === "false") {
      return false;
    }
  }

  return null;
}

function parseDateMs(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isDateOnlyString(value: unknown): value is string {
  return typeof value === "string" && DATE_ONLY_PATTERN.test(value);
}

function utcDayStartMs(dateToken: string): number {
  return Date.parse(`${dateToken}T00:00:00.000Z`);
}

function addUtcDaysToDateToken(dateToken: string, days: number): string {
  const nextMs = utcDayStartMs(dateToken) + days * 86_400_000;

  return new Date(nextMs).toISOString().slice(0, 10);
}

function normalizeDateToken(value: unknown): string | null {
  if (typeof value !== "string" || value.trim().length === 0) {
    return null;
  }

  if (DATE_ONLY_PATTERN.test(value)) {
    return value;
  }

  const parsed = parseDateMs(value);
  if (parsed === null) {
    return null;
  }

  return new Date(parsed).toISOString().slice(0, 10);
}

export function matchesStringRule(
  value: string | null | undefined,
  operator: string,
  rawExpected: unknown,
): boolean {
  const actual = normalizeSearchText(value);
  const expected = normalizeString(rawExpected);

  switch (operator) {
    case "contains":
      return expected === null ? true : actual.includes(expected);
    case "notContains":
      return expected === null ? true : !actual.includes(expected);
    case "startsWith":
      return expected === null ? true : actual.startsWith(expected);
    case "endsWith":
      return expected === null ? true : actual.endsWith(expected);
    case "eq":
      return expected === null ? false : actual === expected;
    case "neq":
    case "ne":
      return expected === null ? true : actual !== expected;
    case "isEmpty":
      return actual.length === 0;
    case "isNotEmpty":
      return actual.length > 0;
    case "in":
      return Array.isArray(rawExpected)
        ? rawExpected
            .map((entry) => normalizeString(entry))
            .filter((entry): entry is string => entry !== null)
            .includes(actual)
        : true;
    case "notIn":
      return Array.isArray(rawExpected)
        ? !rawExpected
            .map((entry) => normalizeString(entry))
            .filter((entry): entry is string => entry !== null)
            .includes(actual)
        : true;
    default:
      return true;
  }
}

export function matchesNumberRule(
  value: number | null | undefined,
  operator: string,
  rawExpected: unknown,
): boolean {
  if (operator === "isEmpty") {
    return value === null || value === undefined;
  }
  if (operator === "isNotEmpty") {
    return value !== null && value !== undefined;
  }
  if (value === null || value === undefined) {
    return true;
  }
  if (operator === "in" && Array.isArray(rawExpected)) {
    return rawExpected.some((entry) => parseNumber(entry) === value);
  }
  if (operator === "notIn" && Array.isArray(rawExpected)) {
    return !rawExpected.some((entry) => parseNumber(entry) === value);
  }

  const expected = parseNumber(rawExpected);
  if (expected === null) {
    return true;
  }

  switch (operator) {
    case "eq":
      return value === expected;
    case "neq":
    case "ne":
      return value !== expected;
    case "gt":
      return value > expected;
    case "gte":
      return value >= expected;
    case "lt":
      return value < expected;
    case "lte":
      return value <= expected;
    default:
      return true;
  }
}

export function matchesBooleanRule(
  value: boolean | null | undefined,
  operator: string,
  rawExpected: unknown,
): boolean {
  if (operator === "isEmpty") {
    return value === null || value === undefined;
  }
  if (operator === "isNotEmpty") {
    return value !== null && value !== undefined;
  }
  if (value === null || value === undefined) {
    return true;
  }

  const expected = parseBoolean(rawExpected);
  if (expected === null) {
    return true;
  }

  switch (operator) {
    case "eq":
      return value === expected;
    case "neq":
    case "ne":
      return value !== expected;
    case "in":
      return Array.isArray(rawExpected)
        ? rawExpected.some((entry) => parseBoolean(entry) === value)
        : true;
    case "notIn":
      return Array.isArray(rawExpected)
        ? !rawExpected.some((entry) => parseBoolean(entry) === value)
        : true;
    default:
      return true;
  }
}

export function matchesDateRule(
  value: string | null | undefined,
  operator: string,
  rawExpected: unknown,
): boolean {
  if (operator === "isEmpty") {
    return value === null || value === undefined || value.length === 0;
  }
  if (operator === "isNotEmpty") {
    return value !== null && value !== undefined && value.length > 0;
  }
  if (!value) {
    return true;
  }

  const actualMs = parseDateMs(value);
  if (actualMs === null) {
    return true;
  }

  if (operator === "eq" || operator === "neq" || operator === "ne") {
    const actualToken = normalizeDateToken(value);

    if (Array.isArray(rawExpected)) {
      const expectedTokens = rawExpected
        .map((entry) => normalizeDateToken(entry))
        .filter((entry): entry is string => entry !== null);
      const matches =
        actualToken !== null && expectedTokens.includes(actualToken);

      return operator === "eq" ? matches : !matches;
    }

    const expectedToken = normalizeDateToken(rawExpected);
    if (expectedToken === null || actualToken === null) {
      return true;
    }

    return operator === "eq"
      ? actualToken === expectedToken
      : actualToken !== expectedToken;
  }

  if (isDateOnlyString(rawExpected)) {
    const dayStartMs = utcDayStartMs(rawExpected);
    const nextDayStartMs = utcDayStartMs(
      addUtcDaysToDateToken(rawExpected, 1),
    );

    switch (operator) {
      case "gt":
        return actualMs >= nextDayStartMs;
      case "gte":
        return actualMs >= dayStartMs;
      case "lt":
        return actualMs < dayStartMs;
      case "lte":
        return actualMs < nextDayStartMs;
      default:
        return true;
    }
  }

  const expectedMs = parseDateMs(rawExpected);
  if (expectedMs === null) {
    return true;
  }

  switch (operator) {
    case "gt":
      return actualMs > expectedMs;
    case "gte":
      return actualMs >= expectedMs;
    case "lt":
      return actualMs < expectedMs;
    case "lte":
      return actualMs <= expectedMs;
    default:
      return true;
  }
}

export function isBackendFilterNode(
  value: unknown,
): value is BackendFilterNode {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;
  if (candidate.kind === "rule") {
    return (
      typeof candidate.field === "string" &&
      typeof candidate.operator === "string"
    );
  }

  if (candidate.kind === "group") {
    return (
      (candidate.op === "and" || candidate.op === "or") &&
      Array.isArray(candidate.children) &&
      candidate.children.every((child) => isBackendFilterNode(child))
    );
  }

  return false;
}

export function parseFilterNode(
  filter: string | undefined,
): BackendFilterNode | null {
  if (!filter) {
    return null;
  }

  try {
    const parsed = JSON.parse(filter) as unknown;
    return isBackendFilterNode(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function matchesFilterNode<TItem>(
  item: TItem,
  node: BackendFilterNode | null,
  matchesRule: (item: TItem, rule: BackendFilterRule) => boolean,
): boolean {
  if (node === null) {
    return true;
  }

  if (node.kind === "rule") {
    return matchesRule(item, node);
  }

  if (node.children.length === 0) {
    return true;
  }

  return node.op === "and"
    ? node.children.every((child) =>
        matchesFilterNode(item, child, matchesRule),
      )
    : node.children.some((child) =>
        matchesFilterNode(item, child, matchesRule),
      );
}
