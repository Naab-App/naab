import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import { api } from '@/api';
import {
  type LanguagePreference,
  ensureLocaleLoaded,
  getDirection,
  resolveLanguagePreference
} from '@/integrations/i18n/config';
import {
  buildAppearancePreferencesUpdate,
  commitUserPreferencesUpdate
} from '@/lib/convex/user-preferences';
import type { AppearanceFormSchema } from '@/schemas/pages/_app/settings/appearance';
import { createAppearanceFormSchema } from '@/schemas/pages/_app/settings/appearance';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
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
  applyReduceMotion,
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
    openCommandPaletteOnType: appearance.openCommandPaletteOnType,
    reduceMotion: appearance.reduceMotion,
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

function isTextLikeElement(element: HTMLElement | null) {
  if (!element) {
    return false;
  }

  if (element.tagName === 'TEXTAREA') {
    return true;
  }

  if (element.tagName === 'INPUT') {
    const input = element as HTMLInputElement;
    const type = input.type;

    if (
      type === 'checkbox' ||
      type === 'radio' ||
      type === 'button' ||
      type === 'submit' ||
      type === 'reset' ||
      type === 'file'
    ) {
      return false;
    }

    return true;
  }

  return Boolean(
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

  return Boolean(
    element.closest?.(
      [
        '[role="option"]',
        '[role="listbox"]',
        '[data-slot="select-content"]',
        '[data-slot="select-item"]',
        '[data-slot="popover-content"]'
      ].join(', ')
    )
  );
}

const APPEARANCE_ENTER_SAVE_DOM_BLOCKERS = [
  '[data-dms-dialog-open="true"]',
  '[data-slot="steps-dialog-content"]',
  '[data-slot="dialog-stack-content"]',
  '[data-vaul-drawer][data-state="open"]',
  'dialog[open]',
  '[data-dms-command-palette-root="true"]',
  '[role="alertdialog"][aria-modal="true"]',
  '[role="dialog"][aria-modal="true"]'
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

  return Boolean(root?.closest(APPEARANCE_ENTER_SAVE_DOM_BLOCKERS));
}

export function useSettings() {
  const { t, i18n } = useTranslation();
  const store = useUserPreferencesStore();
  const appearance = useUserPreferencesStore((state) => state.appearance);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { tab } = useSearch({ from: '/_app/settings' });
  const activeTab = tab ?? DEFAULT_SETTINGS_TAB;
  const { isPermissionsReady } = usePermissions();
  const canAccessBilling = isPermissionsReady;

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
    store.setRemoteSyncPaused(activeTab === 'appearance' && isDirty);
  }, [activeTab, isDirty, store]);

  useEffect(() => {
    return () => {
      store.setRemoteSyncPaused(false);
    };
  }, [store]);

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
    if (activeTab !== 'profile') {
      return;
    }

    void queryClient
      .prefetchQuery(api.accountDeletion.queryOptions.ownedClinics())
      .catch(() => void 0);
    void queryClient
      .prefetchQuery(api.accountDeletion.queryOptions.eligibleOwners())
      .catch(() => void 0);
  }, [activeTab, queryClient]);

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
      store.setAppearance({ theme });
      applyThemeMode(theme);
    },
    [form, store]
  );

  const handleLanguageChange = useCallback(
    (language: LanguagePreference) => {
      form.setValue('language', language, { shouldDirty: true });
      store.setAppearance({ language });
      const resolved = resolveLanguagePreference(language);
      void ensureLocaleLoaded(resolved)
        .then(() => i18n.changeLanguage(resolved))
        .catch(() => undefined);
      document.documentElement.dir = getDirection(resolved);
      document.documentElement.lang = resolved;
    },
    [form, i18n, store]
  );

  const handleSidebarChange = useCallback(
    (sidebar: SidebarPreference) => {
      form.setValue('sidebar', sidebar, { shouldDirty: true });
      const nextAppearance: Parameters<typeof store.setAppearance>[0] = {
        sidebar
      };
      if (sidebar === 'open') {
        nextAppearance.sidebarLastOpen = true;
      } else if (sidebar === 'closed') {
        nextAppearance.sidebarLastOpen = false;
      } else if (sidebar === 'remember') {
        nextAppearance.sidebarLastOpen = appearanceEntrySidebarOpenRef.current;
      }
      store.setAppearance(nextAppearance);
    },
    [form, store]
  );

  const handleHideNumbersChange = useCallback(
    (hideNumbers: boolean) => {
      form.setValue('hideNumbers', hideNumbers, { shouldDirty: true });
      store.setAppearance({ hideNumbers });
    },
    [form, store]
  );

  const handleOpenCommandPaletteOnTypeChange = useCallback(
    (openCommandPaletteOnType: boolean) => {
      form.setValue('openCommandPaletteOnType', openCommandPaletteOnType, {
        shouldDirty: true
      });
      store.setAppearance({ openCommandPaletteOnType });
    },
    [form, store]
  );

  const handleReduceMotionChange = useCallback(
    (reduceMotion: boolean) => {
      form.setValue('reduceMotion', reduceMotion, { shouldDirty: true });
      store.setAppearance({ reduceMotion });
      applyReduceMotion(reduceMotion);
    },
    [form, store]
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
      store.setAppearance({ calendarZoom });
    },
    [form, store]
  );

  const handleUseVisitsChange = useCallback(
    (useVisits: boolean) => {
      form.setValue('useVisits', useVisits, { shouldDirty: true });
      store.setAppearance({ useVisits });
    },
    [form, store]
  );

  const handleAlwaysShowNumpadChange = useCallback(
    (alwaysShowNumpad: boolean) => {
      form.setValue('alwaysShowNumpad', alwaysShowNumpad, {
        shouldDirty: true
      });
      store.setAppearance({ alwaysShowNumpad });
    },
    [form, store]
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

        store.setAppearance(nextAppearance);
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
        applyReduceMotion(values.reduceMotion);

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
    [form, store, i18n, t]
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
    applyReduceMotion(savedAppearance.reduceMotion);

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
    store.setAppearance(savedAppearance);
    form.reset(getAppearanceDefaults(savedAppearance));
  }, [form, store, i18n]);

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
    handleOpenCommandPaletteOnTypeChange,
    handleReduceMotionChange,
    handleUnsavedChangesBehaviourChange,
    handleCalendarZoomChange,
    handleUseVisitsChange,
    handleAlwaysShowNumpadChange,
    submitAppearanceForm,
    handleCancel,
    unsavedChangesDialog
  };
}
