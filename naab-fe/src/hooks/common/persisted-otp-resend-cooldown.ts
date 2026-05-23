import { useCallback, useEffect, useState } from 'react';
import type { OtpResendFlow } from '@/@types/common/lib/otp-resend-cooldown';
import { useOtpResendCooldownSeconds } from '@/hooks/common/otp-resend-cooldown-seconds';
import {
  OTP_RESEND_COOLDOWN_MS,
  clearOtpResendCooldown,
  persistOtpResendNotBefore,
  readPersistedOtpResendNotBefore
} from '@/utils/core/auth/otp-resend-cooldown';

interface UsePersistedOtpResendCooldownOptions {
  flow: OtpResendFlow;
  email: string;
}

function resolvePersistedResendAvailableAt(
  flow: OtpResendFlow,
  email: string
): Date | null {
  const notBefore = readPersistedOtpResendNotBefore(flow, email);
  if (notBefore !== null && notBefore > Date.now()) {
    return new Date(notBefore);
  }
  if (notBefore !== null && notBefore <= Date.now()) {
    clearOtpResendCooldown(flow, email);
  }

  return null;
}

export function usePersistedOtpResendCooldown(
  options: UsePersistedOtpResendCooldownOptions
) {
  const { flow, email } = options;
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(null);
  const resendCooldownSecondsRemaining =
    useOtpResendCooldownSeconds(resendAvailableAt);
  const isResendCooldownActive = !!resendAvailableAt;

  const syncFromPersisted = useCallback(() => {
    if (!email) {
      setResendAvailableAt(null);

      return;
    }
    setResendAvailableAt(resolvePersistedResendAvailableAt(flow, email));
  }, [email, flow]);

  const markResendSent = useCallback(() => {
    if (!email) {
      return;
    }
    const nextAvailableAt = Date.now() + OTP_RESEND_COOLDOWN_MS;
    setResendAvailableAt(new Date(nextAvailableAt));
    persistOtpResendNotBefore(flow, email, nextAvailableAt);
  }, [email, flow]);

  const clearResendCooldown = useCallback(() => {
    if (!email) {
      return;
    }
    clearOtpResendCooldown(flow, email);
    setResendAvailableAt(null);
  }, [email, flow]);

  const activatePersistedCooldownIfActive = useCallback(() => {
    if (!email) {
      return false;
    }
    const notBefore = readPersistedOtpResendNotBefore(flow, email);
    if (notBefore !== null && notBefore > Date.now()) {
      setResendAvailableAt(new Date(notBefore));

      return true;
    }

    return false;
  }, [email, flow]);

  useEffect(() => {
    if (!resendAvailableAt || !email) {
      return;
    }
    const msRemaining = resendAvailableAt.getTime() - Date.now();
    if (msRemaining <= 0) {
      clearResendCooldown();

      return;
    }
    const timeoutId = window.setTimeout(() => {
      clearResendCooldown();
    }, msRemaining);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [clearResendCooldown, email, resendAvailableAt]);

  return {
    resendAvailableAt,
    resendCooldownSecondsRemaining,
    isResendCooldownActive,
    syncFromPersisted,
    markResendSent,
    clearResendCooldown,
    activatePersistedCooldownIfActive
  };
}
