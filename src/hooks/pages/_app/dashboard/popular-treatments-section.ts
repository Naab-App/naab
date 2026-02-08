import { useCallback, useMemo, useState } from 'react';

import { api } from '@/api';

export type TimePeriod = 'day' | 'week' | 'month' | 'lifetime';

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

export function usePopularTreatmentsSection() {
  const [period, setPeriod] = useState<TimePeriod>('week');
  const query = api.dashboard.hooks.useGetPopularTreatments();

  const treatments = useMemo<TreatmentItem[]>(() => {
    if (!query.data?.data || query.data.data.length === 0) {
      return [];
    }

    const top10 = query.data.data.slice(0, 10);
    const totalCount = top10.reduce((sum, item) => sum + item.count, 0);

    return top10.map((item, index) => ({
      title: item.title,
      count: item.count,
      percentage:
        totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0,
      color: TREATMENT_COLORS[index] ?? TREATMENT_COLORS[0]!
    }));
  }, [query.data]);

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

  const handlePeriodChange = useCallback((newPeriod: TimePeriod) => {
    setPeriod(newPeriod);
  }, []);

  return {
    treatments,
    gaugeSegments,
    totalCount,
    period,
    handlePeriodChange,
    isLoading: query.isLoading,
    isEmpty: treatments.length === 0
  };
}
