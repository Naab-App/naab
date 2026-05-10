export function groupCounts(values: Iterable<string>): Map<string, number> {
  const counts = new Map<string, number>();

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }

  return counts;
}

export function sortCountEntries(
  entries: Iterable<[string, number]>
): [string, number][] {
  return [...entries].sort(
    ([leftLabel, leftCount], [rightLabel, rightCount]) =>
      rightCount - leftCount || leftLabel.localeCompare(rightLabel)
  );
}

export function formatCountBreakdown(
  entries: Iterable<[string, number]>,
  maxItems = 3
): string {
  const sorted = sortCountEntries(entries);
  const visible = sorted.slice(0, maxItems);
  const hidden = sorted.slice(maxItems);

  const parts = visible.map(([label, count]) => `${count} ${label}`);
  if (hidden.length > 0) {
    const hiddenCount = hidden.reduce((sum, [, count]) => sum + count, 0);
    parts.push(`${hiddenCount} more`);
  }

  return parts.join(', ');
}

export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`
): string {
  return count === 1 ? singular : plural;
}
