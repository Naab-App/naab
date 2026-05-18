export type SearchTextInput = unknown;

const ARABIC_DIACRITICS_REGEX =
  /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed]/g;
const LATIN_COMBINING_MARKS_REGEX = /[\u0300-\u036f]/g;
const TATWEEL_REGEX = /\u0640/g;
const ARABIC_ALEF_VARIANTS_REGEX = /[\u0625\u0623\u0622\u0671]/g;
const WHITESPACE_REGEX = /\s+/g;

export function normalizeSearchText(value: SearchTextInput): string {
  if (value === null || value === undefined) {
    return "";
  }

  return String(value)
    .normalize("NFKD")
    .replace(ARABIC_DIACRITICS_REGEX, "")
    .replace(LATIN_COMBINING_MARKS_REGEX, "")
    .replace(TATWEEL_REGEX, "")
    .replace(ARABIC_ALEF_VARIANTS_REGEX, "\u0627")
    .replace(/\u0624/g, "\u0648")
    .replace(/\u0626/g, "\u064a")
    .replace(/\u0649/g, "\u064a")
    .replace(/\u0629/g, "\u0647")
    .replace(/\u0621/g, "")
    .trim()
    .toLowerCase()
    .replace(WHITESPACE_REGEX, " ");
}

export function searchTextIncludes(
  value: SearchTextInput,
  query: SearchTextInput,
): boolean {
  const normalizedQuery = normalizeSearchText(query);

  return (
    normalizedQuery.length === 0 ||
    normalizeSearchText(value).includes(normalizedQuery)
  );
}
