import { useCallback, useEffect, useRef, type RefObject } from 'react';
import type { PendingChanges } from '@/hooks/pages/_app/patient-detail/teeth-diagram/pending-changes';

interface PendingVisitIdResolution {
  promise: Promise<string | null>;
  resolve: (visitId: string | null) => void;
}

export function useVisitIdResolution(
  patientId: string,
  pendingChangesRef: RefObject<PendingChanges>,
  savingSnapshotRef: RefObject<PendingChanges | null>,
  batchSavePromiseRef: RefObject<Promise<unknown> | null>,
  onTriggerBatchSave: () => void
) {
  const tempIdMapRef = useRef<Map<string, string>>(new Map());
  const visitRenderIdsRef = useRef<Map<string, string>>(new Map());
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
    tempIdMapRef.current.clear();
    visitRenderIdsRef.current.clear();
    clearPendingVisitIdResolutions();
  }, [clearPendingVisitIdResolutions, patientId]);

  const getVisitRenderId = useCallback((visitId: string) => {
    return visitRenderIdsRef.current.get(visitId) ?? visitId;
  }, []);

  const resolveVisitId = useCallback(
    async (visitId: string): Promise<string | null> => {
      if (!visitId.startsWith('temp-')) {
        return visitId;
      }

      const knownRealId = tempIdMapRef.current.get(visitId);
      if (knownRealId) {
        return knownRealId;
      }

      const isPendingCreate = pendingChangesRef.current.createVisits.some(
        (create) => create.tempId === visitId
      );
      const isSavingCreate =
        savingSnapshotRef.current?.createVisits.some(
          (create) => create.tempId === visitId
        ) === true;

      if (!isPendingCreate && !isSavingCreate) {
        return null;
      }

      const resolution = getVisitIdResolution(visitId);

      if (isPendingCreate && !batchSavePromiseRef.current) {
        onTriggerBatchSave();
      }

      return resolution.promise;
    },
    [
      batchSavePromiseRef,
      getVisitIdResolution,
      onTriggerBatchSave,
      pendingChangesRef,
      savingSnapshotRef
    ]
  );

  return {
    tempIdMapRef,
    visitRenderIdsRef,
    getVisitIdResolution,
    settleVisitIdResolution,
    settleVisitIdResolutions,
    clearPendingVisitIdResolutions,
    getVisitRenderId,
    resolveVisitId
  };
}
