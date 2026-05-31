import { useSyncExternalStore } from 'react';
import type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';

type TreatmentDragStoreListener = () => void;

const EMPTY_PREVIEW_TOOTH_NUMBERS: ReadonlySet<number> = new Set();

interface TreatmentDragStoreSnapshot {
  activeTreatment: DraggableTreatment | null;
  previewColor: string | null;
  previewToothNumbers: ReadonlySet<number>;
}

export interface TreatmentDragStore {
  getSnapshot: () => TreatmentDragStoreSnapshot;
  subscribe: (listener: TreatmentDragStoreListener) => () => void;
  setActiveTreatment: (treatment: DraggableTreatment) => void;
  setPreview: (
    previewColor: string | null,
    previewToothNumbers: ReadonlySet<number>
  ) => void;
  clearPreview: () => void;
  clearActiveTreatment: () => void;
}

function arePreviewToothNumbersEqual(
  left: ReadonlySet<number>,
  right: ReadonlySet<number>
): boolean {
  if (left === right) {
    return true;
  }
  if (left.size !== right.size) {
    return false;
  }
  for (const toothNumber of left) {
    if (!right.has(toothNumber)) {
      return false;
    }
  }

  return true;
}

export function createTreatmentDragStore(): TreatmentDragStore {
  let snapshot: TreatmentDragStoreSnapshot = {
    activeTreatment: null,
    previewColor: null,
    previewToothNumbers: EMPTY_PREVIEW_TOOTH_NUMBERS
  };
  const listeners = new Set<TreatmentDragStoreListener>();

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  const updateSnapshot = (next: Partial<TreatmentDragStoreSnapshot>) => {
    snapshot = { ...snapshot, ...next };
    notify();
  };

  const clearPreview = () => {
    if (
      snapshot.previewColor === null &&
      snapshot.previewToothNumbers.size === 0
    ) {
      return;
    }

    updateSnapshot({
      previewColor: null,
      previewToothNumbers: EMPTY_PREVIEW_TOOTH_NUMBERS
    });
  };

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    setActiveTreatment: (treatment) => {
      if (Object.is(snapshot.activeTreatment, treatment)) {
        return;
      }

      updateSnapshot({
        activeTreatment: treatment
      });
    },
    setPreview: (previewColor, previewToothNumbers) => {
      const nextToothNumbers = previewColor
        ? previewToothNumbers
        : EMPTY_PREVIEW_TOOTH_NUMBERS;
      const nextColor = previewColor ?? null;

      if (
        snapshot.previewColor === nextColor &&
        arePreviewToothNumbersEqual(
          snapshot.previewToothNumbers,
          nextToothNumbers
        )
      ) {
        return;
      }

      updateSnapshot({
        previewColor: nextColor,
        previewToothNumbers: nextToothNumbers
      });
    },
    clearPreview,
    clearActiveTreatment: () => {
      if (
        snapshot.activeTreatment === null &&
        snapshot.previewColor === null &&
        snapshot.previewToothNumbers.size === 0
      ) {
        return;
      }

      updateSnapshot({
        activeTreatment: null,
        previewColor: null,
        previewToothNumbers: EMPTY_PREVIEW_TOOTH_NUMBERS
      });
    }
  };
}

export function useTreatmentDragStoreSnapshot(store: TreatmentDragStore) {
  return useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot().activeTreatment,
    () => store.getSnapshot().activeTreatment
  );
}

export function useTreatmentDropDisabledSnapshot(
  store: TreatmentDragStore,
  toothNumber: number,
  getIsTreatmentDropDisabled: (toothNumber: number) => boolean
) {
  const activeTreatment = useSyncExternalStore(
    store.subscribe,
    () => store.getSnapshot().activeTreatment,
    () => store.getSnapshot().activeTreatment
  );

  return activeTreatment ? getIsTreatmentDropDisabled(toothNumber) : false;
}
