import { useEffect, useState } from 'react';

function getSecondsRemaining(resendAt: Date | null): number {
  if (!resendAt) {
    return 0;
  }

  return Math.max(0, Math.ceil((resendAt.getTime() - Date.now()) / 1000));
}

export function useOtpResendCooldownSeconds(
  resendAvailableAt: Date | null
): number {
  const [, setTick] = useState(0);

  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }

    const intervalId = window.setInterval(
      () => setTick((tick) => tick + 1),
      1000
    );

    return () => window.clearInterval(intervalId);
  }, [resendAvailableAt]);

  return getSecondsRemaining(resendAvailableAt);
}
