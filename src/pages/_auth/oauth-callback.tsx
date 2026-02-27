import { useEffect } from 'react';
import { authClient } from '@/lib/auth-client';

const OAUTH_CALLBACK_CHANNEL = 'oauth-callback';

export function OAuthCallbackPage() {
  useEffect(() => {
    (async () => {
      try {
        const session = await authClient.getSession();
        const message = session?.data
          ? { type: 'oauth-success' as const }
          : {
              type: 'oauth-error' as const,
              error: 'No session found after OAuth'
            };

        if (window.opener) {
          window.opener.postMessage(
            { channel: OAUTH_CALLBACK_CHANNEL, ...message },
            window.location.origin
          );
        }
      } catch {
        if (window.opener) {
          window.opener.postMessage(
            {
              channel: OAUTH_CALLBACK_CHANNEL,
              type: 'oauth-error',
              error: 'Failed to verify session'
            },
            window.location.origin
          );
        }
      } finally {
        window.close();
      }
    })();
  }, []);

  return null;
}
