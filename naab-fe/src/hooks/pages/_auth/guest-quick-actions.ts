import {
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore
} from 'react';
import {
  type Locale,
  SUPPORTED_LANGUAGES,
  getDirection,
  i18n,
  resolveLanguagePreference,
  resolveLocale
} from '@/integrations/i18n/config';
import { useGlobalStore } from '@/stores/global';
import { useUserPreferencesStore } from '@/stores/user-preferences';

const LANGUAGE_CHANGE_SUPPRESS_TOOLTIP_MS = 400;
const LONG_PRESS_DURATION_MS = 1000;

function subscribeToLanguageChanged(callback: () => void): () => void {
  const handler = () => {
    callback();
  };

  i18n.on('languageChanged', handler);

  return () => {
    i18n.off('languageChanged', handler);
  };
}

function getLanguageSnapshot(): Locale {
  return resolveLocale(i18n.resolvedLanguage ?? i18n.language);
}

export function useGuestQuickActions() {
  const currentLanguage = useSyncExternalStore(
    subscribeToLanguageChanged,
    getLanguageSnapshot,
    getLanguageSnapshot
  );
  const languagePreference = useUserPreferencesStore(
    (store) => store.appearance.language
  );
  const setLanguage = useGlobalStore((store) => store.setLanguage);
  const setAppearance = useUserPreferencesStore((store) => store.setAppearance);
  const setDirtyField = useUserPreferencesStore((store) => store.setDirtyField);
  const preferredLanguage =
    languagePreference === 'system'
      ? currentLanguage
      : resolveLanguagePreference(languagePreference);
  const currentIndex = SUPPORTED_LANGUAGES.indexOf(preferredLanguage);
  const nextLanguage =
    SUPPORTED_LANGUAGES[(currentIndex + 1) % SUPPORTED_LANGUAGES.length];
  const [isLanguageChanging, setIsLanguageChanging] = useState(false);
  const [isTooltipPinned, setIsTooltipPinned] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const longPressActivatedRef = useRef(false);

  const clearLongPressTimer = useCallback(() => {
    if (longPressTimerRef.current !== null) {
      globalThis.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearLongPressTimer();
    };
  }, [clearLongPressTimer]);

  useEffect(() => {
    if (!isLanguageChanging) {
      return;
    }

    const timerId = globalThis.setTimeout(() => {
      setIsLanguageChanging(false);
    }, LANGUAGE_CHANGE_SUPPRESS_TOOLTIP_MS);

    return () => {
      globalThis.clearTimeout(timerId);
    };
  }, [isLanguageChanging]);

  useEffect(() => {
    if (!isTooltipPinned) {
      return;
    }

    const handleOutsidePointerDown = (event: PointerEvent) => {
      if (
        buttonRef.current &&
        event.target instanceof Node &&
        buttonRef.current.contains(event.target)
      ) {
        return;
      }
      setIsTooltipPinned(false);
    };

    globalThis.document.addEventListener(
      'pointerdown',
      handleOutsidePointerDown
    );

    return () => {
      globalThis.document.removeEventListener(
        'pointerdown',
        handleOutsidePointerDown
      );
    };
  }, [isTooltipPinned]);

  const handleToggleLanguage = useCallback(() => {
    setIsLanguageChanging(true);
    setAppearance({ language: nextLanguage, languageDetected: true });
    setLanguage(nextLanguage);
    document.documentElement.dir = getDirection(nextLanguage);
    document.documentElement.lang = nextLanguage;
    setDirtyField('language', true);
  }, [nextLanguage, setAppearance, setDirtyField, setLanguage]);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (event.pointerType !== 'touch') {
        return;
      }

      longPressActivatedRef.current = false;
      clearLongPressTimer();
      longPressTimerRef.current = globalThis.setTimeout(() => {
        longPressActivatedRef.current = true;
        setIsTooltipPinned(true);
      }, LONG_PRESS_DURATION_MS);
    },
    [clearLongPressTimer]
  );

  const handlePointerEnd = useCallback(() => {
    clearLongPressTimer();
  }, [clearLongPressTimer]);

  const handleClick = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      if (longPressActivatedRef.current) {
        longPressActivatedRef.current = false;
        event.preventDefault();

        return;
      }
      setIsTooltipPinned(false);
      void handleToggleLanguage();
    },
    [handleToggleLanguage]
  );

  const handleContextMenu = useCallback(
    (event: MouseEvent<HTMLButtonElement>) => {
      event.preventDefault();
    },
    []
  );

  return {
    buttonRef,
    isLanguageChanging,
    isTooltipPinned,
    handlePointerDown,
    handlePointerEnd,
    handleClick,
    handleContextMenu
  };
}
