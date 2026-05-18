import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import {
  type LanguagePreference,
  ensureLocaleLoaded,
  getDirection,
  resolveLanguagePreference
} from '@/integrations/i18n/config';
import { clearPersistedQueryCache } from '@/lib/convex/query-persistence';
import {
  buildAppearancePreferencesUpdate,
  commitUserPreferencesUpdate
} from '@/lib/convex/user-preferences-sync';
import type { AppearanceFormSchema } from '@/schemas/pages/_app/settings/appearance';
import { createAppearanceFormSchema } from '@/schemas/pages/_app/settings/appearance';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import { useUnsavedChanges } from '@/hooks/common/unsaved-changes';
import {
  type FontSize,
  type SidebarPreference,
  type ThemeMode,
  type UnsavedChangesBehaviour,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  type ColorTransitionCoords,
  type ForegroundOverride,
  applyFontSize,
  applyPrimaryColor,
  applyPrimaryColorWithTransition,
  applyThemeMode
} from '@/utils/common/apply-preferences';

const DEFAULT_SETTINGS_TAB: SettingsTab = 'profile';

export type SettingsHook = ReturnType<typeof useSettings>;

function getAppearanceDefaults(
  appearance: ReturnType<typeof useUserPreferencesStore.getState>['appearance']
): AppearanceFormSchema {
  return {
    primaryColor: appearance.primaryColor,
    foregroundOverride: appearance.foregroundOverride,
    fontSize: appearance.fontSize,
    theme: appearance.theme,
    language: appearance.language,
    sidebar: appearance.sidebar,
    hideNumbers: appearance.hideNumbers,
    hideToothNumbers: appearance.hideToothNumbers,
    queryPersistenceDisabled: appearance.queryPersistenceDisabled,
    showQueryDevtools: appearance.showQueryDevtools,
    openCommandPaletteOnType: appearance.openCommandPaletteOnType,
    unsavedChangesBehaviour: appearance.unsavedChangesBehaviour,
    calendarZoom: appearance.calendarZoom,
    useVisits: appearance.useVisits,
    alwaysShowNumpad: appearance.alwaysShowNumpad
  };
}

function resolveSidebarOpenState(
  sidebar: SidebarPreference,
  sidebarLastOpen: boolean
) {
  switch (sidebar) {
    case 'closed':
      return false;
    case 'remember':
      return sidebarLastOpen;
    case 'open':
    default:
      return true;
  }
}

function getKeyboardEventTarget(event: KeyboardEvent): HTMLElement | null {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

const NON_TEXT_INPUT_TYPES = new Set([
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file'
]);

function isTextLikeElement(element: HTMLElement | null) {
  if (!element) {
    return false;
  }

  if (element.tagName === 'TEXTAREA') {
    return true;
  }

  if (element.tagName === 'INPUT') {
    return !NON_TEXT_INPUT_TYPES.has((element as HTMLInputElement).type);
  }

  return !!(
    element.isContentEditable ||
    element.closest?.('[contenteditable="true"], [role="textbox"]')
  );
}

function isSubmitTriggerElement(element: HTMLElement | null) {
  return element instanceof HTMLButtonElement && element.type === 'submit';
}

function isOverlaySelectionElement(element: HTMLElement | null) {
  if (!element) {
    return false;
  }

  return !!element.closest?.(
    [
      '[role="option"]',
      '[role="listbox"]',
      '[data-slot="select-content"]',
      '[data-slot="select-item"]',
      '[data-slot="popover-content"]'
    ].join(', ')
  );
}

const APPEARANCE_ENTER_SAVE_DOM_BLOCKERS = [
  '[data-dms-dialog-open="true"]',
  '[data-slot="steps-dialog-content"]',
  '[data-vaul-drawer][data-state="open"]',
  'dialog[open]',
  '[data-dms-command-palette-root="true"]'
].join(', ');

function isElementVisiblyLaidOut(element: HTMLElement) {
  return element.getClientRects().length > 0;
}

function hasVisibleAppearanceEnterSaveDomBlocker() {
  if (typeof document === 'undefined') {
    return false;
  }

  const elements = document.querySelectorAll<HTMLElement>(
    APPEARANCE_ENTER_SAVE_DOM_BLOCKERS
  );

  for (const element of elements) {
    if (isElementVisiblyLaidOut(element)) {
      return true;
    }
  }

  return false;
}

function shouldDeferAppearanceEnterSave(target: HTMLElement | null) {
  if (hasVisibleAppearanceEnterSaveDomBlocker()) {
    return true;
  }

  if (typeof document === 'undefined') {
    return false;
  }

  const root =
    target ??
    (document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null);

  return !!root?.closest(APPEARANCE_ENTER_SAVE_DOM_BLOCKERS);
}

export function useSettings() {
  const { t, i18n } = useTranslation();
  const setAppearance = useUserPreferencesStore((s) => s.setAppearance);
  const setRemoteSyncPaused = useUserPreferencesStore(
    (s) => s.setRemoteSyncPaused
  );
  const appearance = useUserPreferencesStore((state) => state.appearance);
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/settings' });
  const activeTab = tab ?? DEFAULT_SETTINGS_TAB;
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canAccessBilling =
    isPermissionsReady && hasPermission(PERMISSIONS.SUBSCRIPTION_READ);

  const [isSaving, setIsSaving] = useState(false);
  const savedAppearanceRef = useRef(appearance);

  const savedSidebarLastOpenRef = useRef(appearance.sidebarLastOpen);
  const appearanceEntrySidebarOpenRef = useRef(
    resolveSidebarOpenState(appearance.sidebar, appearance.sidebarLastOpen)
  );

  const appearanceFormSchema = useMemo(
    () => createAppearanceFormSchema(t),
    [t]
  );
  const form = useForm<AppearanceFormSchema>({
    defaultValues: getAppearanceDefaults(appearance),
    resolver: zodResolver(appearanceFormSchema) as never,
    mode: 'onChange'
  });

  const { isDirty } = form.formState;
  const formState = form.watch();
  const shouldWarnOnLeave = isDirty && activeTab === 'appearance';

  useEffect(() => {
    setRemoteSyncPaused(activeTab === 'appearance' && isDirty);
  }, [activeTab, isDirty, setRemoteSyncPaused]);

  useEffect(() => {
    return () => {
      setRemoteSyncPaused(false);
    };
  }, [setRemoteSyncPaused]);

  useEffect(() => {
    if (activeTab !== 'appearance' || isDirty) {
      return;
    }

    savedAppearanceRef.current = appearance;
    savedSidebarLastOpenRef.current = appearance.sidebarLastOpen;
    appearanceEntrySidebarOpenRef.current = resolveSidebarOpenState(
      appearance.sidebar,
      appearance.sidebarLastOpen
    );
    form.reset(getAppearanceDefaults(appearance));
  }, [activeTab, appearance, form, isDirty]);

  useEffect(() => {
    if (activeTab !== 'billing' || !isPermissionsReady) {
      return;
    }

    if (!canAccessBilling) {
      navigate({
        to: '/settings',
        search: (prev) => ({
          ...prev,
          tab: undefined
        }),
        replace: true
      });
    }
  }, [activeTab, canAccessBilling, isPermissionsReady, navigate]);

  const handlePrimaryColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      form.setValue('primaryColor', color, { shouldDirty: true });
      const foregroundOverride = form.getValues('foregroundOverride');
      applyPrimaryColorWithTransition(color, coords, foregroundOverride);
    },
    [form]
  );

  const handleForegroundOverrideChange = useCallback(
    (foregroundOverride: ForegroundOverride) => {
      form.setValue('foregroundOverride', foregroundOverride, {
        shouldDirty: true
      });
      const currentColor = form.getValues('primaryColor');
      applyPrimaryColor(currentColor, foregroundOverride);
    },
    [form]
  );

  const handleFontSizeChange = useCallback(
    (fontSize: FontSize) => {
      form.setValue('fontSize', fontSize, { shouldDirty: true });
      applyFontSize(fontSize);
    },
    [form]
  );

  const handleThemeChange = useCallback(
    (theme: ThemeMode) => {
      form.setValue('theme', theme, { shouldDirty: true });
      setAppearance({ theme });
      applyThemeMode(theme);
    },
    [form, setAppearance]
  );

  const handleLanguageChange = useCallback(
    (language: LanguagePreference) => {
      form.setValue('language', language, { shouldDirty: true });
      setAppearance({ language });
      const resolved = resolveLanguagePreference(language);
      void ensureLocaleLoaded(resolved)
        .then(() => i18n.changeLanguage(resolved))
        .catch(() => undefined);
      document.documentElement.dir = getDirection(resolved);
      document.documentElement.lang = resolved;
    },
    [form, i18n, setAppearance]
  );

  const handleSidebarChange = useCallback(
    (sidebar: SidebarPreference) => {
      form.setValue('sidebar', sidebar, { shouldDirty: true });
      const nextAppearance: Parameters<typeof setAppearance>[0] = {
        sidebar
      };
      if (sidebar === 'open') {
        nextAppearance.sidebarLastOpen = true;
      } else if (sidebar === 'closed') {
        nextAppearance.sidebarLastOpen = false;
      } else if (sidebar === 'remember') {
        nextAppearance.sidebarLastOpen = appearanceEntrySidebarOpenRef.current;
      }
      setAppearance(nextAppearance);
    },
    [form, setAppearance]
  );

  const handleHideNumbersChange = useCallback(
    (hideNumbers: boolean) => {
      form.setValue('hideNumbers', hideNumbers, { shouldDirty: true });
      setAppearance({ hideNumbers });
    },
    [form, setAppearance]
  );

  const handleHideToothNumbersChange = useCallback(
    (hideToothNumbers: boolean) => {
      form.setValue('hideToothNumbers', hideToothNumbers, {
        shouldDirty: true
      });
      setAppearance({ hideToothNumbers });
    },
    [form, setAppearance]
  );

  const handleOpenCommandPaletteOnTypeChange = useCallback(
    (openCommandPaletteOnType: boolean) => {
      form.setValue('openCommandPaletteOnType', openCommandPaletteOnType, {
        shouldDirty: true
      });
      setAppearance({ openCommandPaletteOnType });
    },
    [form, setAppearance]
  );

  const handleQueryPersistenceDisabledChange = useCallback(
    (queryPersistenceDisabled: boolean) => {
      form.setValue('queryPersistenceDisabled', queryPersistenceDisabled, {
        shouldDirty: true
      });
    },
    [form]
  );

  const handleShowQueryDevtoolsChange = useCallback(
    (showQueryDevtools: boolean) => {
      form.setValue('showQueryDevtools', showQueryDevtools, {
        shouldDirty: true
      });
      setAppearance({ showQueryDevtools });
    },
    [form, setAppearance]
  );

  const handleUnsavedChangesBehaviourChange = useCallback(
    (unsavedChangesBehaviour: UnsavedChangesBehaviour) => {
      form.setValue('unsavedChangesBehaviour', unsavedChangesBehaviour, {
        shouldDirty: true
      });
    },
    [form]
  );

  const handleCalendarZoomChange = useCallback(
    (calendarZoom: number) => {
      form.setValue('calendarZoom', calendarZoom, { shouldDirty: true });
      setAppearance({ calendarZoom });
    },
    [form, setAppearance]
  );

  const handleUseVisitsChange = useCallback(
    (useVisits: boolean) => {
      form.setValue('useVisits', useVisits, { shouldDirty: true });
      setAppearance({ useVisits });
    },
    [form, setAppearance]
  );

  const handleAlwaysShowNumpadChange = useCallback(
    (alwaysShowNumpad: boolean) => {
      form.setValue('alwaysShowNumpad', alwaysShowNumpad, {
        shouldDirty: true
      });
      setAppearance({ alwaysShowNumpad });
    },
    [form, setAppearance]
  );

  const saveAppearance = useCallback(
    async (values: AppearanceFormSchema) => {
      setIsSaving(true);

      try {
        const nextAppearance = {
          ...useUserPreferencesStore.getState().appearance,
          ...values
        };
        if (values.sidebar === 'open') {
          nextAppearance.sidebarLastOpen = true;
        } else if (values.sidebar === 'closed') {
          nextAppearance.sidebarLastOpen = false;
        }

        setAppearance(nextAppearance);
        if (nextAppearance.queryPersistenceDisabled) {
          await clearPersistedQueryCache();
        }

        await commitUserPreferencesUpdate(
          buildAppearancePreferencesUpdate(
            useUserPreferencesStore.getState().appearance
          )
        );

        const resolvedLanguage = resolveLanguagePreference(values.language);
        if (resolvedLanguage !== i18n.language) {
          await ensureLocaleLoaded(resolvedLanguage);
          await i18n.changeLanguage(resolvedLanguage);
          document.documentElement.dir = getDirection(resolvedLanguage);
          document.documentElement.lang = resolvedLanguage;
        }

        applyThemeMode(values.theme);
        applyPrimaryColor(values.primaryColor, values.foregroundOverride);
        applyFontSize(values.fontSize);

        const currentSidebarLastOpen =
          useUserPreferencesStore.getState().appearance.sidebarLastOpen;
        savedSidebarLastOpenRef.current = currentSidebarLastOpen;
        savedAppearanceRef.current =
          useUserPreferencesStore.getState().appearance;
        appearanceEntrySidebarOpenRef.current = resolveSidebarOpenState(
          values.sidebar,
          currentSidebarLastOpen
        );
        form.reset(getAppearanceDefaults(savedAppearanceRef.current));
        toast.success(t('settings.saveSuccess'));
      } catch {
        toast.error(t('toast.error.saveFailed'));
      } finally {
        setIsSaving(false);
      }
    },
    [form, setAppearance, i18n, t]
  );

  const submitAppearanceForm = useMemo(
    () =>
      form.handleSubmit(saveAppearance, () => {
        toast.error(t('errors.validationError'));
      }),
    [form, saveAppearance, t]
  );

  const handleCancel = useCallback(async () => {
    const savedAppearance = savedAppearanceRef.current;

    applyPrimaryColor(
      savedAppearance.primaryColor,
      savedAppearance.foregroundOverride
    );
    applyFontSize(savedAppearance.fontSize);
    applyThemeMode(savedAppearance.theme);

    const resolvedLanguage = resolveLanguagePreference(
      savedAppearance.language
    );
    if (resolvedLanguage !== i18n.language) {
      await ensureLocaleLoaded(resolvedLanguage);
      await i18n.changeLanguage(resolvedLanguage);
      document.documentElement.dir = getDirection(resolvedLanguage);
      document.documentElement.lang = resolvedLanguage;
    }

    savedSidebarLastOpenRef.current = savedAppearance.sidebarLastOpen;
    appearanceEntrySidebarOpenRef.current = resolveSidebarOpenState(
      savedAppearance.sidebar,
      savedAppearance.sidebarLastOpen
    );
    setAppearance(savedAppearance);
    form.reset(getAppearanceDefaults(savedAppearance));
  }, [form, setAppearance, i18n]);

  const { dialog: unsavedChangesDialog } = useUnsavedChanges({
    isDirty: shouldWarnOnLeave,
    onLeave: handleCancel
  });

  useEffect(() => {
    const appearanceEnterSaveActive =
      activeTab === 'appearance' && isDirty && !isSaving;

    if (!appearanceEnterSaveActive) {
      return;
    }

    const onDocumentEnterCapture = (event: KeyboardEvent) => {
      if (event.key !== 'Enter' || event.isComposing) {
        return;
      }

      const target = getKeyboardEventTarget(event);
      if (shouldDeferAppearanceEnterSave(target)) {
        return;
      }

      if (
        isTextLikeElement(target) ||
        isSubmitTriggerElement(target) ||
        isOverlaySelectionElement(target)
      ) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      void submitAppearanceForm();
    };

    document.addEventListener('keydown', onDocumentEnterCapture, true);

    return () => {
      document.removeEventListener('keydown', onDocumentEnterCapture, true);
    };
  }, [activeTab, isDirty, isSaving, submitAppearanceForm]);

  const setActiveTab = useCallback(
    (nextTab: SettingsTab) => {
      navigate({
        to: '/settings',
        search: (prev) => ({
          ...prev,
          tab: nextTab === DEFAULT_SETTINGS_TAB ? undefined : nextTab
        })
      });
    },
    [navigate]
  );

  return {
    activeTab,
    setActiveTab,
    canAccessBilling,
    form,
    formState,
    isDirty,
    isSaving,
    handlePrimaryColorChange,
    handleForegroundOverrideChange,
    handleFontSizeChange,
    handleThemeChange,
    handleLanguageChange,
    handleSidebarChange,
    handleHideNumbersChange,
    handleHideToothNumbersChange,
    handleOpenCommandPaletteOnTypeChange,
    handleQueryPersistenceDisabledChange,
    handleShowQueryDevtoolsChange,
    handleUnsavedChangesBehaviourChange,
    handleCalendarZoomChange,
    handleUseVisitsChange,
    handleAlwaysShowNumpadChange,
    submitAppearanceForm,
    handleCancel,
    unsavedChangesDialog
  };
}
