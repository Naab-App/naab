import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SettingsTab } from '@/@types/pages/_app/settings';
import {
  type LanguagePreference,
  changeAppLanguage,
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
  type AppearanceFormOnlyKey,
  type AppearanceFormSyncKey,
  buildSidebarAppearancePatch,
  getKeyboardEventTarget,
  isOverlaySelectionElement,
  isSubmitTriggerElement,
  isTextLikeElement,
  resolveSidebarLastOpenForPreference,
  shouldDeferAppearanceEnterSave
} from '@/hooks/pages/_app/settings/settings-appearance.logic';
import {
  type FontSize,
  type SidebarPreference,
  type UnsavedChangesBehaviour,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  type ColorTransitionCoords,
  type ForegroundOverride,
  applyFontSize,
  applyPrimaryColor,
  applyPrimaryColorWithoutTransitions,
  ensureLightAppearance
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
  return resolveSidebarLastOpenForPreference(sidebar, sidebarLastOpen);
}

export function useSettings() {
  const { t } = useTranslation();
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

  const syncAppearanceField = useCallback(
    <K extends AppearanceFormSyncKey>(key: K) =>
      (value: AppearanceFormSchema[K]) => {
        form.setValue(key, value as never, { shouldDirty: true });
        setAppearance({ [key]: value });
      },
    [form, setAppearance]
  );

  const setDirtyFormField = useCallback(
    <K extends AppearanceFormOnlyKey>(key: K, value: AppearanceFormSchema[K]) => {
      form.setValue(key, value as never, { shouldDirty: true });
    },
    [form]
  );

  const handlePrimaryColorChange = useCallback(
    (color: string, _coords?: ColorTransitionCoords) => {
      form.setValue('primaryColor', color, { shouldDirty: true });
      const foregroundOverride = form.getValues('foregroundOverride');
      applyPrimaryColorWithoutTransitions(color, foregroundOverride);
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

  const handleLanguageChange = useCallback(
    (language: LanguagePreference) => {
      form.setValue('language', language, { shouldDirty: true });
      setAppearance({ language });
      const resolved = resolveLanguagePreference(language);
      void changeAppLanguage(resolved).catch(() => undefined);
    },
    [form, setAppearance]
  );

  const handleSidebarChange = useCallback(
    (sidebar: SidebarPreference) => {
      form.setValue('sidebar', sidebar, { shouldDirty: true });
      setAppearance(
        buildSidebarAppearancePatch(
          sidebar,
          appearanceEntrySidebarOpenRef.current
        )
      );
    },
    [form, setAppearance]
  );

  const handleHideNumbersChange = useMemo(
    () => syncAppearanceField('hideNumbers'),
    [syncAppearanceField]
  );
  const handleHideToothNumbersChange = useMemo(
    () => syncAppearanceField('hideToothNumbers'),
    [syncAppearanceField]
  );
  const handleOpenCommandPaletteOnTypeChange = useMemo(
    () => syncAppearanceField('openCommandPaletteOnType'),
    [syncAppearanceField]
  );
  const handleQueryPersistenceDisabledChange = useCallback(
    (queryPersistenceDisabled: boolean) => {
      setDirtyFormField('queryPersistenceDisabled', queryPersistenceDisabled);
    },
    [setDirtyFormField]
  );
  const handleShowQueryDevtoolsChange = useMemo(
    () => syncAppearanceField('showQueryDevtools'),
    [syncAppearanceField]
  );
  const handleUnsavedChangesBehaviourChange = useCallback(
    (unsavedChangesBehaviour: UnsavedChangesBehaviour) => {
      setDirtyFormField('unsavedChangesBehaviour', unsavedChangesBehaviour);
    },
    [setDirtyFormField]
  );
  const handleCalendarZoomChange = useMemo(
    () => syncAppearanceField('calendarZoom'),
    [syncAppearanceField]
  );
  const handleUseVisitsChange = useMemo(
    () => syncAppearanceField('useVisits'),
    [syncAppearanceField]
  );
  const handleAlwaysShowNumpadChange = useMemo(
    () => syncAppearanceField('alwaysShowNumpad'),
    [syncAppearanceField]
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
        await changeAppLanguage(resolvedLanguage);

        ensureLightAppearance();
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
    [form, setAppearance, t]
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
    ensureLightAppearance();

    const resolvedLanguage = resolveLanguagePreference(
      savedAppearance.language
    );
    await changeAppLanguage(resolvedLanguage);

    savedSidebarLastOpenRef.current = savedAppearance.sidebarLastOpen;
    appearanceEntrySidebarOpenRef.current = resolveSidebarOpenState(
      savedAppearance.sidebar,
      savedAppearance.sidebarLastOpen
    );
    setAppearance(savedAppearance);
    form.reset(getAppearanceDefaults(savedAppearance));
  }, [form, setAppearance]);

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
