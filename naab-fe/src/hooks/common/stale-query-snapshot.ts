import { useEffect, useMemo, useState } from 'react';

interface UseStaleQuerySnapshotParams<T> {
  data: T;
  queryStateKey: string;
  isLoading: boolean;
}

export function useStaleQuerySnapshot<T>(params: UseStaleQuerySnapshotParams<T>) {
  const [settledData, setSettledData] = useState(params.data);
  const [settledQueryStateKey, setSettledQueryStateKey] = useState<
    string | null
  >(null);

  useEffect(() => {
    if (params.isLoading) {
      return;
    }

    setSettledData(params.data);
    setSettledQueryStateKey(params.queryStateKey);
  }, [params.data, params.isLoading, params.queryStateKey]);

  const isTransitioning =
    settledQueryStateKey !== null &&
    settledQueryStateKey !== params.queryStateKey &&
    params.isLoading;

  const displayData = useMemo(
    () => (isTransitioning ? settledData : params.data),
    [isTransitioning, params.data, settledData]
  );

  return { displayData, isTransitioning };
}
