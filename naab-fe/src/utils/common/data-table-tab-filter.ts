export function doesDataTableTabFieldMatchFilter(
  value: unknown,
  tabFilter: string
): boolean {
  return (Array.isArray(value) ? value : [value]).some(
    (item) => String(item) === tabFilter
  );
}
