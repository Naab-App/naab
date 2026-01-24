import { useMemo } from 'react';

import { dashboard } from '@/api/dashboard';

export interface PopularTreatmentData {
  title: string;
  count: number;
  fullMark: number;
}

export function usePopularTreatments() {
  const query = dashboard.useGetPopularTreatments();

  const data = useMemo<PopularTreatmentData[]>(() => {
    if (!query.data?.data || query.data.data.length === 0) {
      return [];
    }
    const maxCount = Math.max(...query.data.data.map((item) => item.count), 1);
    const fullMark = Math.ceil(maxCount * 1.2);
    return query.data.data.map((item) => ({
      title: item.title,
      count: item.count,
      fullMark
    }));
  }, [query.data]);

  return {
    data,
    isLoading: query.isLoading,
    isEmpty: data.length === 0
  };
}
