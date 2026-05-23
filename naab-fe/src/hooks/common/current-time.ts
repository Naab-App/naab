import { useEffect, useState } from 'react';

export function useCurrentTime() {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    const tick = () => setCurrentTime(new Date());
    const now = new Date();
    const msIntoMinute = now.getSeconds() * 1000 + now.getMilliseconds();
    const msUntilNextMinute = (60_000 - msIntoMinute) % 60_000;

    let intervalId: number | undefined;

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
