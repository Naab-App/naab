import {
  type FocusEvent,
  type PointerEvent,
  useCallback,
  useRef,
  useState
} from 'react';
import { appEnv } from '@/config/env';
import { useTranslation } from 'react-i18next';
import { shouldUseGoogleFedCm } from '@/utils/common/google-fedcm';
import { getGoogleLocale } from '@/utils/common/google-locale';

export function useAuthGoogleButton() {
  const { i18n } = useTranslation();
  const buttonWrapperRef = useRef<HTMLDivElement>(null);
  const [isShellHovered, setIsShellHovered] = useState(false);
  const [isShellFocused, setIsShellFocused] = useState(false);

  const updateHoverState = useCallback((clientX: number, clientY: number) => {
    const rect = buttonWrapperRef.current?.getBoundingClientRect();

    if (!rect) {
      setIsShellHovered(false);

      return;
    }

    const isWithinBounds =
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom;

    setIsShellHovered(isWithinBounds);
  }, []);

  const handlePointerEnter = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      updateHoverState(event.clientX, event.clientY);
    },
    [updateHoverState]
  );

  const handlePointerMove = useCallback(
    (event: PointerEvent<HTMLDivElement>) => {
      updateHoverState(event.clientX, event.clientY);
    },
    [updateHoverState]
  );

  const handlePointerLeave = useCallback(() => {
    setIsShellHovered(false);
  }, []);

  const handleFocusCapture = useCallback(() => {
    setIsShellFocused(true);
  }, []);

  const handleBlurCapture = useCallback(
    (event: FocusEvent<HTMLDivElement>) => {
      const nextTarget = event.relatedTarget as Node | null;

      if (event.currentTarget.contains(nextTarget)) {
        return;
      }

      setIsShellFocused(false);
    },
    []
  );

  const isShellActive = isShellHovered || isShellFocused;
  const isEnabled = appEnv.VITE_ENABLE_GOOGLE_OAUTH;
  const useGoogleFedCm = shouldUseGoogleFedCm();
  const googleLocale = getGoogleLocale(i18n.language);

  return {
    buttonWrapperRef,
    isShellActive,
    isEnabled,
    useGoogleFedCm,
    googleLocale,
    handlePointerEnter,
    handlePointerMove,
    handlePointerLeave,
    handleFocusCapture,
    handleBlurCapture
  };
}
