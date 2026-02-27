import { useCallback, useEffect, useRef } from 'react';
import { authClient } from '@/lib/auth-client';
import { handleApiError } from '@/utils/common/handle-api-error';

const OAUTH_CALLBACK_CHANNEL = 'oauth-callback';
const POPUP_WIDTH = 500;
const POPUP_HEIGHT = 600;
const POPUP_POLL_INTERVAL_MS = 500;

type SocialProvider = 'google' | 'facebook';

interface PopupOAuthOptions {
  provider: SocialProvider;
  onSuccess: () => void;
  onError?: (error: unknown) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

function getPopupFeatures(): string {
  const left = Math.round(
    window.screenX + (window.outerWidth - POPUP_WIDTH) / 2
  );
  const top = Math.round(
    window.screenY + (window.outerHeight - POPUP_HEIGHT) / 2
  );

  return `width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top},popup=true`;
}

export function usePopupOAuth() {
  const popupRef = useRef<Window | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const cleanup = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    popupRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanup();
      if (popupRef.current && !popupRef.current.closed) {
        popupRef.current.close();
      }
    };
  }, [cleanup]);

  const openPopup = useCallback(
    async ({
      provider,
      onSuccess,
      onError,
      onStart,
      onEnd
    }: PopupOAuthOptions) => {
      onStart?.();

      const handleDone = (error?: unknown) => {
        cleanup();
        onEnd?.();
        if (error) {
          (onError ?? handleApiError)(error);
        } else {
          onSuccess();
        }
      };

      const onMessage = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        if (event.data?.channel !== OAUTH_CALLBACK_CHANNEL) return;

        window.removeEventListener('message', onMessage);

        if (event.data.type === 'oauth-success') {
          handleDone();
        } else {
          handleDone(event.data.error ?? 'OAuth failed');
        }
      };

      window.addEventListener('message', onMessage);

      try {
        const callbackURL = `${window.location.origin}/oauth-callback`;

        const response = await authClient.signIn.social({
          provider,
          callbackURL,
          errorCallbackURL: callbackURL,
          disableRedirect: true
        });

        if (response?.error) {
          window.removeEventListener('message', onMessage);
          handleDone(response.error);

          return;
        }

        const authUrl = (response?.data as { url?: string })?.url;
        if (!authUrl) {
          window.removeEventListener('message', onMessage);
          handleDone('No authorization URL returned');

          return;
        }

        const popup = window.open(authUrl, 'oauth-popup', getPopupFeatures());
        if (!popup) {
          window.removeEventListener('message', onMessage);
          handleDone('Popup was blocked by the browser');

          return;
        }

        popupRef.current = popup;

        pollTimerRef.current = setInterval(() => {
          if (popup.closed) {
            window.removeEventListener('message', onMessage);
            handleDone();
          }
        }, POPUP_POLL_INTERVAL_MS);
      } catch (error) {
        window.removeEventListener('message', onMessage);
        handleDone(error);
      }
    },
    [cleanup]
  );

  return { openPopup };
}
