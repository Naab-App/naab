const noop = () => undefined;

const noopStorage: Storage = {
  length: 0,
  clear: noop,
  getItem: () => null,
  key: () => null,
  removeItem: noop,
  setItem: noop
};

export const createLocalStorageOrNoop = (): Storage =>
  typeof window === 'undefined' ? noopStorage : window.localStorage;
