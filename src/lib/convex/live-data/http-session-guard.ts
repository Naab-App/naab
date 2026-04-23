import { registerSetLoggingOutGlobal } from '@/lib/logout';

let isLoggingOutGlobal = false;

export function setLoggingOutGlobal(value: boolean): void {
  isLoggingOutGlobal = value;
}

registerSetLoggingOutGlobal(setLoggingOutGlobal);

export function isLoggingOut(): boolean {
  return isLoggingOutGlobal;
}

/**
 * No-op: legacy HTTP 401 flow reset. Kept for callers that still clear redirect
 * guard state on navigation.
 */
export function resetUnauthorizedRedirectState(): void {}
