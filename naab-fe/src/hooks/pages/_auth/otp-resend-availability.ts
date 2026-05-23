import { useEffect, useState } from 'react';
import { useOtpResendCooldownSeconds } from '@/hooks/common/otp-resend-cooldown-seconds';
import {
  clearOtpResendCooldown,
  getOtpResendFlowFromVerifyOtpType,
  resolveInitialResendAvailableAt
} from '@/utils/core/auth/otp-resend-cooldown';

export function useOtpResendAvailability(
  type: string | undefined,
  email: string | undefined
) {
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(() =>
    resolveInitialResendAvailableAt(type, email)
  );
  const resendCooldownSecondsRemaining =
    useOtpResendCooldownSeconds(resendAvailableAt);

  useEffect(() => {
    setResendAvailableAt(resolveInitialResendAvailableAt(type, email));
  }, [type, email]);

  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }

    const msRemaining = resendAvailableAt.getTime() - Date.now();
    const flow = getOtpResendFlowFromVerifyOtpType(type);
    if (!flow) {
      return;
    }

    const emailForStorage = email ?? null;
    if (!emailForStorage) {
      return;
    }

    if (msRemaining <= 0) {
      setResendAvailableAt(null);
      clearOtpResendCooldown(flow, emailForStorage);

      return;
    }

    const timeoutId = window.setTimeout(() => {
      setResendAvailableAt(null);
      clearOtpResendCooldown(flow, emailForStorage);
    }, msRemaining);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt, type, email]);

  return {
    resendAvailableAt,
    resendCooldownSecondsRemaining,
    setResendAvailableAt,
    isResendCooldownActive: !!resendAvailableAt
  };
}
