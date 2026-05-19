import type { ResetPasswordContext } from '@/@types/common/lib/reset-password-context';

export type { ResetPasswordContext } from '@/@types/common/lib/reset-password-context';
const RESET_PASSWORD_CONTEXT_KEY = 'naab:reset-password-context';

function isSessionStorageAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.sessionStorage !== 'undefined'
  );
}

function isResetPasswordContext(value: unknown): value is ResetPasswordContext {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const context = value as Partial<ResetPasswordContext>;

  return (
    typeof context.email === 'string' &&
    context.email.length > 0 &&
    typeof context.otp === 'string' &&
    context.otp.length > 0
  );
}

export function readResetPasswordContext(): ResetPasswordContext | null {
  if (!isSessionStorageAvailable()) {
    return null;
  }

  const storedValue = window.sessionStorage.getItem(RESET_PASSWORD_CONTEXT_KEY);
  if (!storedValue) {
    return null;
  }

  try {
    const parsedValue: unknown = JSON.parse(storedValue);
    if (isResetPasswordContext(parsedValue)) {
      return parsedValue;
    }
  } catch {
    void 0;
  }

  clearResetPasswordContext();

  return null;
}

export function writeResetPasswordContext(context: ResetPasswordContext): void {
  if (!isSessionStorageAvailable()) {
    return;
  }

  window.sessionStorage.setItem(
    RESET_PASSWORD_CONTEXT_KEY,
    JSON.stringify(context)
  );
}

export function clearResetPasswordContext(): void {
  if (!isSessionStorageAvailable()) {
    return;
  }

  window.sessionStorage.removeItem(RESET_PASSWORD_CONTEXT_KEY);
}
