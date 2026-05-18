import {
  normalizeSearchText,
  searchTextIncludes,
} from "@naab/shared/search-text";

type SearchTextValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | SearchTextValue[];

export function buildSearchText(...values: SearchTextValue[]): string {
  const parts: string[] = [];

  const visit = (value: SearchTextValue) => {
    if (Array.isArray(value)) {
      for (const item of value) {
        visit(item);
      }
      return;
    }
    if (value === null || value === undefined) {
      return;
    }

    const text = normalizeSearchText(value);
    if (text.length > 0) {
      parts.push(text);
    }
  };

  for (const value of values) {
    visit(value);
  }

  return [...new Set(parts)].join(" ");
}

export function normalizeSearchTerm(value: string | undefined): string | null {
  const normalized = normalizeSearchText(value);
  return normalized && normalized.length > 0 ? normalized : null;
}

export { normalizeSearchText, searchTextIncludes };
