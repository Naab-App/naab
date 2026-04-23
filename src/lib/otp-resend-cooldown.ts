import type { OtpResendFlow } from '@/@types/common/lib/otp-resend-cooldown';

export type { OtpResendFlow } from '@/@types/common/lib/otp-resend-cooldown';
export { OTP_RESEND_COOLDOWN_MS } from '@/constants/common/otp-resend-cooldown';

function isLocalStorageAvailable(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

export function normalizeEmailForOtpCooldown(email: string): string {
  return email.trim().toLowerCase();
}

function resolveStorageKey(
  flow: OtpResendFlow,
  email: string | null
): string | null {
  if (flow === 'two-factor') {
    return 'naab:otp-resend-not-before:two-factor';
  }
  if (!email || email.length === 0) {
    return null;
  }
  const normalized = normalizeEmailForOtpCooldown(email);
  if (flow === 'settings-password-change') {
    return `naab:otp-resend-not-before:settings-password-change:${normalized}`;
  }

  return `naab:otp-resend-not-before:${flow}:${normalized}`;
}

export function readPersistedOtpResendNotBefore(
  flow: OtpResendFlow,
  email: string | null
): number | null {
  if (!isLocalStorageAvailable()) {
    return null;
  }
  const key = resolveStorageKey(flow, email);
  if (!key) {
    return null;
  }
  const raw = window.localStorage.getItem(key);
  if (raw === null) {
    return null;
  }
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) {
    window.localStorage.removeItem(key);

    return null;
  }

  return parsed;
}

export function persistOtpResendNotBefore(
  flow: OtpResendFlow,
  email: string | null,
  notBeforeMs: number
): void {
  if (!isLocalStorageAvailable()) {
    return;
  }
  const key = resolveStorageKey(flow, email);
  if (!key) {
    return;
  }
  window.localStorage.setItem(key, String(notBeforeMs));
}

export function clearOtpResendCooldown(
  flow: OtpResendFlow,
  email: string | null
): void {
  if (!isLocalStorageAvailable()) {
    return;
  }
  const key = resolveStorageKey(flow, email);
  if (!key) {
    return;
  }
  window.localStorage.removeItem(key);
}

export function getOtpResendFlowFromVerifyOtpType(
  type: string | undefined
): OtpResendFlow | null {
  if (type === 'two-factor') {
    return 'two-factor';
  }
  if (type === 'reset-password') {
    return 'reset-password';
  }
  if (type === 'email-verification') {
    return 'email-verification';
  }

  return null;
}

export function resolveInitialResendAvailableAt(
  type: string | undefined,
  email: string | undefined
): Date | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const flow = getOtpResendFlowFromVerifyOtpType(type);
  if (!flow) {
    return null;
  }
  const emailForStorage = flow === 'two-factor' ? null : (email ?? null);
  if (flow !== 'two-factor' && !emailForStorage) {
    return null;
  }
  const notBefore = readPersistedOtpResendNotBefore(
    flow,
    flow === 'two-factor' ? null : emailForStorage
  );
  if (notBefore !== null && notBefore > Date.now()) {
    return new Date(notBefore);
  }
  if (notBefore !== null && notBefore <= Date.now()) {
    clearOtpResendCooldown(
      flow,
      flow === 'two-factor' ? null : emailForStorage
    );
  }

  return null;
}
