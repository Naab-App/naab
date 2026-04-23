import {
  type MouseEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore
} from 'react';
import type {
  PersistedGlobalSettings,
  PersistedStore,
  PersistedUserPreferences
} from '@/@types/pages/_auth/guest-quick-actions';
import {
  type Locale,
  SUPPORTED_LANGUAGES,
  ensureLocaleLoaded,
  getDirection,
  i18n,
  resolveLocale
} from '@/integrations/i18n/config';
import { TranslateIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';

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

const GLOBAL_SETTINGS_STORAGE_KEY = 'global-settings';
const USER_PREFERENCES_STORAGE_KEY = 'user-preferences';

function updatePersistedState<TState>(
  storageKey: string,
  updater: (state: TState) => TState
) {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    const persisted = raw
      ? (JSON.parse(raw) as PersistedStore<TState>)
      : { state: {} as TState };

    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        ...persisted,
        state: updater((persisted.state ?? {}) as TState)
      })
    );
  } catch {
    void 0;
  }
}

function persistGuestLanguage(language: Locale) {
  const direction = getDirection(language);

  updatePersistedState<PersistedGlobalSettings>(
    GLOBAL_SETTINGS_STORAGE_KEY,
    (state) => ({
      ...state,
      direction,
      language
    })
  );

  updatePersistedState<PersistedUserPreferences>(
    USER_PREFERENCES_STORAGE_KEY,
    (state) => ({
      ...state,
      appearance: {
        ...state.appearance,
        language,
        languageDetected: true
      },
      dirtyFields: {
        ...state.dirtyFields,
        language: true
      }
    })
  );
}

export function GuestQuickActions() {
  const { t } = useTranslation();
  const currentLanguage = useSyncExternalStore(
    subscribeToLanguageChanged,
    getLanguageSnapshot,
    getLanguageSnapshot
  );
  const currentIndex = SUPPORTED_LANGUAGES.indexOf(currentLanguage);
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

  const handleToggleLanguage = useCallback(async () => {
    setIsLanguageChanging(true);
    persistGuestLanguage(nextLanguage);
    document.documentElement.dir = getDirection(nextLanguage);
    document.documentElement.lang = nextLanguage;

    try {
      await ensureLocaleLoaded(nextLanguage);
      await i18n.changeLanguage(nextLanguage);
    } catch {
      // language change failed; guest toggle is best-effort
    }
  }, [nextLanguage]);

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

  return (
    <div className="flex gap-x-2 absolute top-3 start-3 z-20">
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          onClick={handleClick}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
          onContextMenu={handleContextMenu}
          aria-label={t('common.tooltips.changeLanguage')}
          className="peer relative inline-flex shrink-0 size-9 p-0 items-center justify-center rounded-lg border border-transparent text-sm outline-none cursor-pointer overflow-hidden transition-all duration-100 hover:text-secondary-foreground hover:bg-secondary active:bg-secondary-active focus-visible:bg-secondary focus-visible:ring-0.4 touch-manipulation select-none"
        >
          <TranslateIcon weight="regular" className="size-5 shrink-0" />
        </button>
        <span
          role="tooltip"
          aria-hidden="true"
          data-pinned={isTooltipPinned ? 'true' : undefined}
          className={cn(
            'pointer-events-none absolute top-full start-0 z-50 mt-1 whitespace-nowrap rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-md shadow-black/5 opacity-0',
            !isLanguageChanging &&
              'origin-top-left rtl:origin-top-right scale-[0.98] transition-[opacity,scale] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] peer-hover:scale-100 peer-hover:opacity-100 peer-focus-visible:scale-100 peer-focus-visible:opacity-100 data-[pinned=true]:scale-100 data-[pinned=true]:opacity-100'
          )}
        >
          {t('common.tooltips.changeLanguage')}
        </span>
      </div>
    </div>
  );
}
