import type { StoreApi } from 'zustand';

type SetState<T> = StoreApi<T>['setState'];

export function setFieldIfChanged<T extends object, K extends keyof T>(
  set: SetState<T>,
  key: K,
  value: T[K]
): void {
  set((state) => (state[key] === value ? state : { [key]: value }));
}

export function incrementMountCount<T extends object>(
  set: SetState<T>,
  key: keyof T
): () => void {
  return () =>
    set((state) => ({ [key]: (state[key] as number) + 1 }));
}

export function decrementMountCount<T extends object>(
  set: SetState<T>,
  key: keyof T
): () => void {
  return () =>
    set((state) =>
      (state[key] as number) === 0
        ? state
        : { [key]: (state[key] as number) - 1 }
    );
}
