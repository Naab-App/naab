import { useCallback, useEffect, useRef } from 'react';
import type { PendingChanges } from '@/utils/pages/_app/patient-detail/teeth-diagram/pending-changes';
import type { PendingVisitIdResolution } from '@/hooks/pages/_app/patient-detail/teeth-diagram/constants';

export function useVisitIdResolution(patientId: string) {
  const pendingVisitIdResolutionsRef = useRef<
    Map<string, PendingVisitIdResolution>
  >(new Map());

  const getVisitIdResolution = useCallback((tempId: string) => {
    const existing = pendingVisitIdResolutionsRef.current.get(tempId);
    if (existing) {
      return existing;
    }

    let resolve!: (visitId: string | null) => void;
    const promise = new Promise<string | null>((promiseResolve) => {
      resolve = promiseResolve;
    });
    const resolution = { promise, resolve };
    pendingVisitIdResolutionsRef.current.set(tempId, resolution);

    return resolution;
  }, []);

  const settleVisitIdResolution = useCallback(
    (tempId: string, visitId: string | null) => {
      const resolution = pendingVisitIdResolutionsRef.current.get(tempId);
      if (!resolution) {
        return;
      }

      resolution.resolve(visitId);
      pendingVisitIdResolutionsRef.current.delete(tempId);
    },
    []
  );

  const settleVisitIdResolutions = useCallback(
    (
      snapshot: PendingChanges | null,
      createdVisitIdsByTempId: ReadonlyMap<string, string>
    ) => {
      if (!snapshot) {
        for (const [
          tempId,
          resolution
        ] of pendingVisitIdResolutionsRef.current) {
          resolution.resolve(createdVisitIdsByTempId.get(tempId) ?? null);
        }
        pendingVisitIdResolutionsRef.current.clear();

        return;
      }

      for (const pendingVisit of snapshot.createVisits) {
        settleVisitIdResolution(
          pendingVisit.tempId,
          createdVisitIdsByTempId.get(pendingVisit.tempId) ?? null
        );
      }
    },
    [settleVisitIdResolution]
  );

  const clearPendingVisitIdResolutions = useCallback(() => {
    for (const resolution of pendingVisitIdResolutionsRef.current.values()) {
      resolution.resolve(null);
    }
    pendingVisitIdResolutionsRef.current.clear();
  }, []);

  useEffect(() => {
    clearPendingVisitIdResolutions();
  }, [clearPendingVisitIdResolutions, patientId]);

  return {
    getVisitIdResolution,
    settleVisitIdResolution,
    settleVisitIdResolutions,
    clearPendingVisitIdResolutions
  };
}

export type VisitIdResolutionHook = ReturnType<typeof useVisitIdResolution>;
