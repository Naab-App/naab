import { useEffect } from 'react';
import { appEnv } from '@/config/env';
import { useConnectionStore } from '@/stores/connection';

export function useOnlineStatus() {
  const setIssue = useConnectionStore((state) => state.setIssue);

  useEffect(() => {
    let abortController: AbortController | null = null;

    const handleOnline = async () => {
      const currentIssue = useConnectionStore.getState().issue;
      if (currentIssue !== 'offline') return;

      abortController?.abort();
      abortController = new AbortController();

      try {
        const response = await fetch(
          `${appEnv.VITE_API_BASE_URL}/api/v1/health`,
          { signal: abortController.signal }
        );
        setIssue(response.ok ? null : 'backend-down');
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError')
          return;
        setIssue('backend-down');
      }
    };

    const handleOffline = () => {
      abortController?.abort();
      setIssue('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      abortController?.abort();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIssue]);
}
