import { useEffect } from 'react';
import { appEnv } from '@/config/env';
import { useConnectionStore } from '@/stores/connection';

const POLL_INTERVAL_MS = 10_000;

export function useRateLimitHealthPoll() {
  const issue = useConnectionStore((state) => state.issue);
  const setIssue = useConnectionStore((state) => state.setIssue);

  useEffect(() => {
    if (issue !== 'rate-limited') return;

    const poll = async () => {
      try {
        const response = await fetch(
          `${appEnv.VITE_API_BASE_URL}/api/v1/health`,
          { credentials: 'include' }
        );
        if (response.ok) {
          setIssue(null);
        }
      } catch {
        // Stay rate-limited on network failure
      }
    };

    const intervalId = setInterval(poll, POLL_INTERVAL_MS);

    return () => clearInterval(intervalId);
  }, [issue, setIssue]);
}
