const noopStorage: Storage = {
  length: 0,
  clear: () => undefined,
  getItem: () => null,
  key: () => null,
  removeItem: () => undefined,
  setItem: () => undefined
};

export function createLocalStorageOrNoop(): Storage {
  if (typeof window === 'undefined') {
    return noopStorage;
  }

  return window.localStorage;
}
