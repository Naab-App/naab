import { useMemo } from 'react';
import type { PopularTreatmentItem } from '@/lib/convex/api';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { mapConvexPopularTreatmentsToResponse } from '@/lib/convex/dashboard-mappers';

export interface TreatmentItem {
  title: string;
  count: number;
  percentage: number;
  color: string;
}

export interface GaugeSegment {
  value: number;
  percentage: number;
  color: string;
  label: string;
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
];
const DEFAULT_TREATMENT_COLOR = 'var(--primary)';

export function usePopularTreatmentsSection() {
  const popularRaw = useQuery(convexApi.dashboard.getPopularTreatments, {});
  const queryData =
    popularRaw !== undefined
      ? mapConvexPopularTreatmentsToResponse(popularRaw)
      : undefined;

  const treatments = useMemo<TreatmentItem[]>(() => {
    if (!queryData?.data || queryData.data.length === 0) {
      return [];
    }

    const top10 = queryData.data.slice(0, 10);
    const totalCount = top10.reduce(
      (sum: number, item: PopularTreatmentItem) => {
        return sum + item.count;
      },
      0
    );

    if (totalCount === 0) {
      return top10.map((item: PopularTreatmentItem, index: number) => ({
        title: item.title,
        count: item.count,
        percentage: 0,
        color: TREATMENT_COLORS[index] ?? DEFAULT_TREATMENT_COLOR
      }));
    }

    const rawPercentages = top10.map(
      (item: PopularTreatmentItem) => (item.count / totalCount) * 100
    );
    const floored = rawPercentages.map(Math.floor);
    let remaining = 100 - floored.reduce((a, b) => a + b, 0);
    const remainders = rawPercentages
      .map((raw, i) => ({ index: i, remainder: raw - floored[i] }))
      .sort((a, b) => b.remainder - a.remainder);

    for (const entry of remainders) {
      if (remaining <= 0) break;
      floored[entry.index] += 1;
      remaining -= 1;
    }

    return top10.map((item: PopularTreatmentItem, index: number) => ({
      title: item.title,
      count: item.count,
      percentage: floored[index],
      color: TREATMENT_COLORS[index] ?? DEFAULT_TREATMENT_COLOR
    }));
  }, [queryData]);

  const gaugeSegments = useMemo<GaugeSegment[]>(() => {
    return treatments.map((treatment) => ({
      value: treatment.count,
      percentage: treatment.percentage,
      color: treatment.color,
      label: treatment.title
    }));
  }, [treatments]);

  const totalCount = useMemo(() => {
    return treatments.reduce((sum, item) => sum + item.count, 0);
  }, [treatments]);

  return {
    treatments,
    gaugeSegments,
    totalCount,
    isLoading: popularRaw === undefined,
    isEmpty: treatments.length === 0
  };
}
