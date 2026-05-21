type ZustandSet<T> = (
  partial: Partial<T> | ((state: T) => Partial<T> | T)
) => void;

function createFieldUpdate<T extends object, K extends keyof T>(
  key: K,
  value: T[K]
): Partial<T> {
  const update: Partial<T> = {};
  update[key] = value;

  return update;
}

export function setFieldIfChanged<T extends object, K extends keyof T>(
  set: ZustandSet<T>,
  key: K,
  value: T[K]
): void {
  set((state) => {
    if (state[key] === value) {
      return state;
    }

    return createFieldUpdate(key, value);
  });
}

export function incrementMountCount<T extends object, K extends keyof T>(
  set: ZustandSet<T>,
  key: K
): () => void {
  return () =>
    set((state) => {
      return createFieldUpdate(key, ((state[key] as number) + 1) as T[K]);
    });
}

export function decrementMountCount<T extends object, K extends keyof T>(
  set: ZustandSet<T>,
  key: K
): () => void {
  return () =>
    set((state) => {
      if ((state[key] as number) === 0) {
        return state;
      }

      return createFieldUpdate(key, ((state[key] as number) - 1) as T[K]);
    });
}
