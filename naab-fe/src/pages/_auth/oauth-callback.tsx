import { useEffect } from 'react';
import { navigateTo } from '@/lib/routing/router';

export function OAuthCallbackPage() {
  useEffect(() => {
    void navigateTo('/sign-in', { replace: true });
  }, []);

  return null;
}
