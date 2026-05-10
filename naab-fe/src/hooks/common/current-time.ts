import { useEffect, useState } from 'react';

export function useCurrentTime() {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    let intervalId: ReturnType<typeof setInterval> | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    const tick = () => setCurrentTime(new Date());
    const startInterval = () => {
      intervalId = setInterval(tick, 60 * 1000);
    };

    tick();

    const now = new Date();
    const msIntoMinute = now.getSeconds() * 1000 + now.getMilliseconds();
    const msUntilNextMinute = msIntoMinute === 0 ? 0 : 60 * 1000 - msIntoMinute;

    timeoutId = setTimeout(() => {
      tick();
      startInterval();
    }, msUntilNextMinute);

    return () => {
      if (timeoutId) clearTimeout(timeoutId);
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  return currentTime;
}
