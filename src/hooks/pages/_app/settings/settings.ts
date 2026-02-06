import { useCallback, useEffect, useRef, useState } from 'react';

import type { SettingsTab } from '@/@types/pages/_app/settings';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  type LanguagePreference,
  getDirection,
  resolveLanguagePreference
} from '@/integrations/i18n/config';
import {
  type AppearanceFormSchema,
  appearanceFormSchema
} from '@/schemas/pages/_app/settings';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useUnsavedChanges } from '@/hooks/common';
import {
  type FontSize,
  type SidebarPreference,
  type ThemeMode,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  type ColorTransitionCoords,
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
    fontSize: appearance.fontSize,
    theme: appearance.theme,
    language: appearance.language,
    sidebar: appearance.sidebar,
    hideNumbers: appearance.hideNumbers
  };
}

export function useSettings() {
  const { t, i18n } = useTranslation();
  const store = useUserPreferencesStore();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/settings' });
  const activeTab = tab ?? DEFAULT_SETTINGS_TAB;

  const [isSaving, setIsSaving] = useState(false);

  const savedSidebarLastOpenRef = useRef(store.appearance.sidebarLastOpen);

  const form = useForm<AppearanceFormSchema>({
    defaultValues: getAppearanceDefaults(store.appearance),
    resolver: zodResolver(appearanceFormSchema),
    mode: 'onChange'
  });

  const { isDirty } = form.formState;
  const formState = form.watch();
  const shouldWarnOnLeave = isDirty && activeTab === 'appearance';

  useEffect(() => {
    if (tab) {
      return;
    }
    navigate({
      to: '/settings',
      search: (prev) => ({ ...prev, tab: DEFAULT_SETTINGS_TAB }),
      replace: true
    });
  }, [navigate, tab]);

  const handlePrimaryColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      form.setValue('primaryColor', color, { shouldDirty: true });
      applyPrimaryColorWithTransition(color, coords);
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
      applyThemeMode(theme);
    },
    [form]
  );

  const handleLanguageChange = useCallback(
    (language: LanguagePreference) => {
      form.setValue('language', language, { shouldDirty: true });
      const resolved = resolveLanguagePreference(language);
      i18n.changeLanguage(resolved);
      document.documentElement.dir = getDirection(resolved);
      document.documentElement.lang = resolved;
    },
    [form, i18n]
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
        nextAppearance.sidebarLastOpen = savedSidebarLastOpenRef.current;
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

  const handleSave = useCallback(async () => {
    setIsSaving(true);

    const values = form.getValues();

    const nextAppearance: Parameters<typeof store.setAppearance>[0] = {
      ...values
    };
    if (values.sidebar === 'open') {
      nextAppearance.sidebarLastOpen = true;
    } else if (values.sidebar === 'closed') {
      nextAppearance.sidebarLastOpen = false;
    }

    store.setAppearance(nextAppearance);

    const resolvedLanguage = resolveLanguagePreference(values.language);
    if (resolvedLanguage !== i18n.language) {
      await i18n.changeLanguage(resolvedLanguage);
      document.documentElement.dir = getDirection(resolvedLanguage);
      document.documentElement.lang = resolvedLanguage;
    }

    applyThemeMode(values.theme);
    applyPrimaryColor(values.primaryColor);
    applyFontSize(values.fontSize);

    savedSidebarLastOpenRef.current = store.appearance.sidebarLastOpen;
    form.reset(values);
    setIsSaving(false);
    toast.success(t('settings.saveSuccess'));
  }, [form, store, i18n, t]);

  const handleCancel = useCallback(async () => {
    const defaults = form.formState.defaultValues as AppearanceFormSchema;

    applyPrimaryColor(defaults.primaryColor);
    applyFontSize(defaults.fontSize);
    applyThemeMode(defaults.theme);

    const resolvedLanguage = resolveLanguagePreference(defaults.language);
    if (resolvedLanguage !== i18n.language) {
      await i18n.changeLanguage(resolvedLanguage);
      document.documentElement.dir = getDirection(resolvedLanguage);
      document.documentElement.lang = resolvedLanguage;
    }

    store.setAppearance({
      sidebar: defaults.sidebar,
      sidebarLastOpen: savedSidebarLastOpenRef.current,
      hideNumbers: defaults.hideNumbers
    });

    form.reset();
  }, [form, store, i18n]);

  const { dialog: unsavedChangesDialog } = useUnsavedChanges({
    isDirty: shouldWarnOnLeave,
    onLeave: handleCancel
  });

  const setActiveTab = useCallback(
    (nextTab: SettingsTab) => {
      navigate({
        to: '/settings',
        search: (prev) => ({ ...prev, tab: nextTab })
      });
    },
    [navigate]
  );

  return {
    activeTab,
    setActiveTab,
    formState,
    isDirty,
    isSaving,
    handlePrimaryColorChange,
    handleFontSizeChange,
    handleThemeChange,
    handleLanguageChange,
    handleSidebarChange,
    handleHideNumbersChange,
    handleSave,
    handleCancel,
    unsavedChangesDialog
  };
}
