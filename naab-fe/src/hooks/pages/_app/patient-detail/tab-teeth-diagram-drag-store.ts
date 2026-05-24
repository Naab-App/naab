import { useSyncExternalStore } from 'react';
import type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';

type TreatmentDragStoreListener = () => void;

interface TreatmentDragStoreSnapshot {
  activeTreatment: DraggableTreatment | null;
}

export interface TreatmentDragStore {
  getSnapshot: () => TreatmentDragStoreSnapshot;
  subscribe: (listener: TreatmentDragStoreListener) => () => void;
  setActiveTreatment: (treatment: DraggableTreatment) => void;
  clearActiveTreatment: () => void;
}

export function createTreatmentDragStore(): TreatmentDragStore {
  let snapshot: TreatmentDragStoreSnapshot = {
    activeTreatment: null
  };
  const listeners = new Set<TreatmentDragStoreListener>();

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  const updateSnapshot = (next: Partial<TreatmentDragStoreSnapshot>) => {
    snapshot = { ...snapshot, ...next };
    notify();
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
    clearActiveTreatment: () => {
      if (snapshot.activeTreatment === null) {
        return;
      }

      updateSnapshot({
        activeTreatment: null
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
