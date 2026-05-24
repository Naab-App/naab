import type { OtpResendFlow } from '@/@types/common/lib/otp-resend-cooldown';

export { OTP_RESEND_COOLDOWN_MS } from '@/constants/common/otp-resend-cooldown';

const VERIFY_OTP_TYPE_TO_FLOW: Record<string, OtpResendFlow> = {
  'reset-password': 'reset-password',
  'email-verification': 'email-verification'
};

function canUseLocalStorage(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

function resolveStorageKey(
  flow: OtpResendFlow,
  email: string | null
): string | null {
  const trimmed = email?.trim();
  if (!trimmed) {
    return null;
  }
  const normalized = trimmed.toLowerCase();
  const prefix =
    flow === 'settings-password-change'
      ? 'naab:otp-resend-not-before:settings-password-change'
      : `naab:otp-resend-not-before:${flow}`;

  return `${prefix}:${normalized}`;
}

function resolveStorageKeyOrNull(
  flow: OtpResendFlow,
  email: string | null
): string | null {
  if (!canUseLocalStorage()) {
    return null;
  }

  return resolveStorageKey(flow, email);
}

export function readPersistedOtpResendNotBefore(
  flow: OtpResendFlow,
  email: string | null
): number | null {
  const key = resolveStorageKeyOrNull(flow, email);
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
  const key = resolveStorageKeyOrNull(flow, email);
  if (!key) {
    return;
  }
  window.localStorage.setItem(key, String(notBeforeMs));
}

export function clearOtpResendCooldown(
  flow: OtpResendFlow,
  email: string | null
): void {
  const key = resolveStorageKeyOrNull(flow, email);
  if (!key) {
    return;
  }
  window.localStorage.removeItem(key);
}

export function getOtpResendFlowFromVerifyOtpType(
  type: string | undefined
): OtpResendFlow | null {
  if (type === undefined) {
    return null;
  }

  return VERIFY_OTP_TYPE_TO_FLOW[type] ?? null;
}

export function resolveInitialResendAvailableAt(
  type: string | undefined,
  email: string | undefined
): Date | null {
  const flow = getOtpResendFlowFromVerifyOtpType(type);
  if (!flow || !email?.trim()) {
    return null;
  }
  const notBefore = readPersistedOtpResendNotBefore(flow, email);
  if (notBefore === null) {
    return null;
  }
  if (notBefore > Date.now()) {
    return new Date(notBefore);
  }
  clearOtpResendCooldown(flow, email);

  return null;
}
