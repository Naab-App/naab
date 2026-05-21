import { useEffect, useState } from 'react';

const getSecondsRemaining = (resendAt: Date | null) =>
  resendAt
    ? Math.max(0, Math.ceil((resendAt.getTime() - Date.now()) / 1000))
    : 0;

export function useOtpResendCooldownSeconds(
  resendAvailableAt: Date | null
): number {
  const [secondsRemaining, setSecondsRemaining] = useState(() =>
    getSecondsRemaining(resendAvailableAt)
  );

  useEffect(() => {
    const sync = () =>
      setSecondsRemaining(getSecondsRemaining(resendAvailableAt));
    sync();
    if (!resendAvailableAt) return;
    const intervalId = window.setInterval(sync, 1000);

    return () => window.clearInterval(intervalId);
  }, [resendAvailableAt]);

  return secondsRemaining;
}
