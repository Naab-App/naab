import { useEffect, useState } from 'react';

const getSecondsRemaining = (resendAt: Date | null) =>
  resendAt
    ? Math.max(0, Math.ceil((resendAt.getTime() - Date.now()) / 1000))
    : 0;

export function useOtpResendCooldownSeconds(
  resendAvailableAt: Date | null
): number {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!resendAvailableAt) return;
    const intervalId = window.setInterval(
      () => setTick((tick) => tick + 1),
      1000
    );

    return () => window.clearInterval(intervalId);
  }, [resendAvailableAt]);

  return getSecondsRemaining(resendAvailableAt);
}
