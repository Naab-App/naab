import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import type { PopularTreatmentItem } from '@/api/dashboard/types';
import { VISIBLE_ITEM_COUNT_COLLAPSED } from '@/components/pages/_app/dashboard/popular-treatments-section/treatment-list/constants';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';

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
  const query = api.dashboard.hooks.useGetPopularTreatments();
  const { hasPermission } = usePermissions();

  const canViewTreatments = hasPermission(PERMISSIONS.MY_VISITS_READ);

  const treatments = useMemo<TreatmentItem[]>(() => {
    if (!query.data?.data || query.data.data.length === 0) {
      return [];
    }

    const top10 = query.data.data.slice(0, 10);
    const totalCount = top10.reduce(
      (sum: number, item: PopularTreatmentItem) => {
        return sum + item.count;
      },
      0
    );

    return top10.map((item: PopularTreatmentItem, index: number) => ({
      title: item.title,
      count: item.count,
      percentage:
        totalCount > 0 ? Math.round((item.count / totalCount) * 100) : 0,
      color: TREATMENT_COLORS[index] ?? DEFAULT_TREATMENT_COLOR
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

  return {
    treatments,
    gaugeSegments,
    totalCount,
    canViewTreatments,
    isLoading: query.isLoading,
    isEmpty: treatments.length === 0
  };
}
