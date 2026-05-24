import { useEffect, useState } from 'react';

export function useCurrentTime() {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setCurrentTime(new Date());
    let intervalId: ReturnType<typeof window.setInterval> | undefined;

    const now = new Date();
    const msUntilNextMinute =
      (60_000 - (now.getSeconds() * 1000 + now.getMilliseconds())) % 60_000;

    const timeoutId = window.setTimeout(() => {
      tick();
      intervalId = window.setInterval(tick, 60_000);
    }, msUntilNextMinute);

    return () => {
      window.clearTimeout(timeoutId);
      if (intervalId !== undefined) {
        window.clearInterval(intervalId);
      }
    };
  }, []);

  return currentTime;
}
