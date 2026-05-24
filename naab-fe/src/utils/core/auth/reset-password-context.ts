import type { ResetPasswordContext } from '@/@types/common/lib/reset-password-context';

export type { ResetPasswordContext } from '@/@types/common/lib/reset-password-context';

const RESET_PASSWORD_CONTEXT_KEY = 'naab:reset-password-context';

function getSessionStorage(): Storage | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return window.sessionStorage;
}

function isResetPasswordContext(value: unknown): value is ResetPasswordContext {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const record = value as Record<string, unknown>;

  return (
    typeof record.email === 'string' &&
    record.email.length > 0 &&
    typeof record.otp === 'string' &&
    record.otp.length > 0
  );
}

export function readResetPasswordContext(): ResetPasswordContext | null {
  const storage = getSessionStorage();
  if (!storage) {
    return null;
  }

  const storedValue = storage.getItem(RESET_PASSWORD_CONTEXT_KEY);
  if (!storedValue) {
    return null;
  }

  try {
    const parsedValue: unknown = JSON.parse(storedValue);
    if (isResetPasswordContext(parsedValue)) {
      return parsedValue;
    }
  } catch {}

  clearResetPasswordContext();

  return null;
}

export function writeResetPasswordContext(context: ResetPasswordContext): void {
  const storage = getSessionStorage();
  if (!storage) {
    return;
  }

  storage.setItem(RESET_PASSWORD_CONTEXT_KEY, JSON.stringify(context));
}

export function clearResetPasswordContext(): void {
  const storage = getSessionStorage();
  if (!storage) {
    return;
  }

  storage.removeItem(RESET_PASSWORD_CONTEXT_KEY);
}
