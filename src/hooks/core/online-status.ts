import { useEffect } from 'react';
import { useConnectionStore } from '@/stores/connection';

export function useOnlineStatus() {
  const setIssue = useConnectionStore((state) => state.setIssue);

  useEffect(() => {
    const handleOnline = () => {
      if (useConnectionStore.getState().issue === 'offline') {
        setIssue(null);
      }
    };

    const handleOffline = () => {
      setIssue('offline');
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIssue]);
}
