import {
  normalizeSearchText,
  searchTextIncludes,
} from "@naab/shared/search-text";

type SearchTextValue =
  | string
  | number
  | null
  | undefined
  | SearchTextValue[];

export function buildSearchText(...values: SearchTextValue[]): string {
  const parts: string[] = [];
  const visit = (value: SearchTextValue): void => {
    if (Array.isArray(value)) {
      value.forEach(visit);
      return;
    }
    const text = normalizeSearchText(value);
    if (text) parts.push(text);
  };
  values.forEach(visit);
  return [...new Set(parts)].join(" ");
}

export function normalizeSearchTerm(value: string | undefined): string | null {
  return normalizeSearchText(value) || null;
}

export { normalizeSearchText, searchTextIncludes };
