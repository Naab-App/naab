import { useMemo, useState } from 'react';
import { VISIBLE_ITEM_COUNT_COLLAPSED } from '@/constants/pages/_app/dashboard';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';
import {
  type PopularTreatmentItem,
  hooks as dashboardHooks
} from '@/lib/convex/data/dashboard';

const TOP_TREATMENT_LIMIT = 10;

export interface TreatmentItem {
  title: string;
  count: number;
  percentage: number;
  color: string;
}

const TREATMENT_COLORS = [
  'var(--primary)',
  'color-mix(in srgb, var(--primary) 85%, transparent)',
  'color-mix(in srgb, var(--primary) 70%, transparent)',
  'color-mix(in srgb, var(--primary) 58%, transparent)',
  'color-mix(in srgb, var(--primary) 48%, transparent)',
  'color-mix(in srgb, var(--primary) 40%, transparent)',
  'color-mix(in srgb, var(--primary) 33%, transparent)',
  'color-mix(in srgb, var(--primary) 27%, transparent)',
  'color-mix(in srgb, var(--primary) 22%, transparent)',
  'color-mix(in srgb, var(--primary) 18%, transparent)'
] as const;
const DEFAULT_TREATMENT_COLOR = 'var(--primary)';

function treatmentColorAt(index: number): string {
  return TREATMENT_COLORS[index] ?? DEFAULT_TREATMENT_COLOR;
}

function distributeIntegerPercentages(counts: number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return counts.map(() => 0);
  }

  const rawPercentages = counts.map((count) => (count / total) * 100);
  const percentages = rawPercentages.map(Math.floor);
  let remaining = 100 - percentages.reduce((sum, value) => sum + value, 0);
  const remainderOrder = rawPercentages
    .map((raw, index) => ({ index, remainder: raw - percentages[index] }))
    .sort((a, b) => b.remainder - a.remainder);

  for (const { index } of remainderOrder) {
    if (remaining <= 0) break;
    percentages[index] += 1;
    remaining -= 1;
  }

  return percentages;
}

function mapToTreatmentItems(items: PopularTreatmentItem[]): TreatmentItem[] {
  if (items.length === 0) {
    return [];
  }

  const topItems = items.slice(0, TOP_TREATMENT_LIMIT);
  const percentages = distributeIntegerPercentages(
    topItems.map((item) => item.count)
  );

  return topItems.map((item, index) => ({
    title: item.title,
    count: item.count,
    percentage: percentages[index],
    color: treatmentColorAt(index)
  }));
}

export function usePopularTreatmentsSection() {
  const popularQuery = dashboardHooks.useGetDashboardPopularTreatments();
  const treatments = useMemo(
    () => mapToTreatmentItems(popularQuery.data?.data ?? []),
    [popularQuery.data]
  );
  const isLoading = popularQuery.isPending;
  const isEmpty = treatments.length === 0;
  const [isExpanded, setIsExpanded] = useState(false);
  const { bindPress } = useMouseImmediatePress();
  const expandTogglePress = useMemo(
    () => bindPress(() => setIsExpanded((prev) => !prev)),
    [bindPress]
  );
  const hasExpandableItems = treatments.length > VISIBLE_ITEM_COUNT_COLLAPSED;
  const isExpandClickable = !isLoading && !isEmpty && hasExpandableItems;

  return {
    treatments,
    isLoading,
    isEmpty,
    isExpanded,
    isExpandClickable,
    expandTogglePress
  };
}
