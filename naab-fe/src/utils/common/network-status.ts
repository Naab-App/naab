export function isBrowserOffline(): boolean {
  return globalThis.navigator?.onLine === false;
}
