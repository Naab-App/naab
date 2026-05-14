export function doesDataTableTabFieldMatchFilter(
  value: unknown,
  tabFilter: string
): boolean {
  if (Array.isArray(value)) {
    return value.some((item) => String(item) === tabFilter);
  }

  return String(value) === tabFilter;
}
