import { useSyncExternalStore } from 'react';
import type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';

type TreatmentDragStoreListener = () => void;

export interface TreatmentDragStore {
  getSnapshot: () => DraggableTreatment | null;
  subscribe: (listener: TreatmentDragStoreListener) => () => void;
  setActiveTreatment: (treatment: DraggableTreatment) => void;
  clearActiveTreatment: () => void;
}

export function createTreatmentDragStore(): TreatmentDragStore {
  let activeTreatment: DraggableTreatment | null = null;
  const listeners = new Set<TreatmentDragStoreListener>();

  const notify = () => {
    listeners.forEach((listener) => listener());
  };

  return {
    getSnapshot: () => activeTreatment,
    subscribe: (listener) => {
      listeners.add(listener);

      return () => {
        listeners.delete(listener);
      };
    },
    setActiveTreatment: (treatment) => {
      if (Object.is(activeTreatment, treatment)) {
        return;
      }

      activeTreatment = treatment;
      notify();
    },
    clearActiveTreatment: () => {
      if (activeTreatment === null) {
        return;
      }

      activeTreatment = null;
      notify();
    }
  };
}

export function useTreatmentDragStoreSnapshot(store: TreatmentDragStore) {
  return useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot
  );
}
