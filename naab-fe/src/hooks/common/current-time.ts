import { useEffect, useState } from 'react';

export function useCurrentTime() {
  const [currentTime, setCurrentTime] = useState(() => new Date());

  useEffect(() => {
    let intervalId: number | undefined;
    const tick = () => setCurrentTime(new Date());

    tick();
    const now = new Date();
    const msIntoMinute = now.getSeconds() * 1000 + now.getMilliseconds();

    const timeoutId = window.setTimeout(
      () => {
        tick();
        intervalId = window.setInterval(tick, 60_000);
      },
      msIntoMinute ? 60_000 - msIntoMinute : 0
    );

    return () => {
      window.clearTimeout(timeoutId);
      window.clearInterval(intervalId);
    };
  }, []);

  return currentTime;
}
