import { useMemo } from 'react';
import {
  type PopularTreatmentItem,
  hooks as dashboardHooks,
  mapConvexPopularTreatmentsToResponse
} from '@/lib/convex/data/dashboard';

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
const MAX_TREATMENTS = 10;

function treatmentColor(index: number): string {
  return TREATMENT_COLORS[index] ?? DEFAULT_TREATMENT_COLOR;
}

function distributePercentages(counts: number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return counts.map(() => 0);
  }

  const raw = counts.map((count) => (count / total) * 100);
  const floored = raw.map(Math.floor);
  let remaining = 100 - floored.reduce((sum, value) => sum + value, 0);
  const order = raw
    .map((value, index) => ({ index, remainder: value - floored[index] }))
    .sort((a, b) => b.remainder - a.remainder);

  for (const { index } of order) {
    if (remaining <= 0) break;
    floored[index] += 1;
    remaining -= 1;
  }

  return floored;
}

function mapPopularTreatments(items: PopularTreatmentItem[]): TreatmentItem[] {
  if (items.length === 0) {
    return [];
  }

  const top10 = items.slice(0, MAX_TREATMENTS);
  const percentages = distributePercentages(top10.map((item) => item.count));

  return top10.map((item, index) => ({
    title: item.title,
    count: item.count,
    percentage: percentages[index] ?? 0,
    color: treatmentColor(index)
  }));
}

export function usePopularTreatmentsSection() {
  const popularQuery = dashboardHooks.useGetDashboardPopularTreatments();
  const popularRaw = popularQuery.data;
  const sourceItems =
    popularRaw !== undefined
      ? mapConvexPopularTreatmentsToResponse(popularRaw).data
      : undefined;

  const treatments = useMemo(
    () => mapPopularTreatments(sourceItems ?? []),
    [sourceItems]
  );

  return {
    treatments,
    isLoading: popularQuery.isPending,
    isEmpty: treatments.length === 0
  };
}
