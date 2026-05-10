import { useEffect, useState } from 'react';

export function getOtpResendCooldownSecondsRemaining(
  resendAvailableAt: Date | null
): number {
  if (!resendAvailableAt) {
    return 0;
  }
  const msRemaining = resendAvailableAt.getTime() - Date.now();

  return Math.max(0, Math.ceil(msRemaining / 1000));
}

export function useOtpResendCooldownSeconds(
  resendAvailableAt: Date | null
): number {
  const [secondsRemaining, setSecondsRemaining] = useState(() =>
    getOtpResendCooldownSecondsRemaining(resendAvailableAt)
  );

  useEffect(() => {
    const syncSecondsRemaining = () => {
      setSecondsRemaining(
        getOtpResendCooldownSecondsRemaining(resendAvailableAt)
      );
    };

    syncSecondsRemaining();
    if (!resendAvailableAt) {
      return;
    }
    const intervalId = window.setInterval(syncSecondsRemaining, 1000);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [resendAvailableAt]);

  return secondsRemaining;
}
