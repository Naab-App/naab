import { useCallback, useEffect, useState } from 'react';

import type {
  AppearanceSettings,
  SettingsTab
} from '@/@types/pages/_app/settings';
import { userPreferences } from '@/api/user-preferences';
import { type Locale, getDirection } from '@/integrations/i18n/config';
import { useBlocker, useNavigate, useSearch } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import {
  type FontSize,
  type ThemeMode,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor,
  applyThemeMode
} from '@/utils/common/apply-preferences';

const DEFAULT_SETTINGS_TAB: SettingsTab = 'profile';

export type SettingsHook = ReturnType<typeof useSettings>;

export function useSettings() {
  const { t, i18n } = useTranslation();
  const store = useUserPreferencesStore();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/settings' });
  const activeTab = tab ?? DEFAULT_SETTINGS_TAB;

  const updatePreferencesMutation = userPreferences.useUpdateUserPreferences();

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const shouldWarnOnLeave = isDirty && activeTab === 'appearance';

  const [formState, setFormState] = useState<AppearanceSettings>({
    primaryColor: store.appearance.primaryColor,
    fontSize: store.appearance.fontSize,
    theme: store.appearance.theme,
    language: store.appearance.language
  });

  useEffect(() => {
    setFormState({
      primaryColor: store.appearance.primaryColor,
      fontSize: store.appearance.fontSize,
      theme: store.appearance.theme,
      language: store.appearance.language
    });
  }, [
    store.appearance.primaryColor,
    store.appearance.fontSize,
    store.appearance.theme,
    store.appearance.language
  ]);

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

  useEffect(() => {
    if (!shouldWarnOnLeave) {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [shouldWarnOnLeave]);

  useEffect(() => {
    const hasChanges =
      formState.primaryColor !== store.appearance.primaryColor ||
      formState.fontSize !== store.appearance.fontSize ||
      formState.theme !== store.appearance.theme ||
      formState.language !== store.appearance.language;
    setIsDirty(hasChanges);
  }, [formState, store.appearance]);

  const handlePrimaryColorChange = useCallback((color: string) => {
    setFormState((prev) => ({ ...prev, primaryColor: color }));
    applyPrimaryColor(color);
  }, []);

  const handleFontSizeChange = useCallback((fontSize: FontSize) => {
    setFormState((prev) => ({ ...prev, fontSize }));
    applyFontSize(fontSize);
  }, []);

  const handleThemeChange = useCallback((theme: ThemeMode) => {
    setFormState((prev) => ({ ...prev, theme }));
    applyThemeMode(theme);
  }, []);

  const handleLanguageChange = useCallback(
    (language: Locale) => {
      setFormState((prev) => ({ ...prev, language }));
      i18n.changeLanguage(language);
      document.documentElement.dir = getDirection(language);
      document.documentElement.lang = language;
    },
    [i18n]
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      await updatePreferencesMutation.mutateAsync({
        primaryColor: formState.primaryColor,
        fontSize: formState.fontSize,
        theme: formState.theme,
        language: formState.language
      });

      store.setAppearance(formState);

      if (formState.language !== i18n.language) {
        await i18n.changeLanguage(formState.language);
        document.documentElement.dir = getDirection(formState.language);
        document.documentElement.lang = formState.language;
      }

      applyThemeMode(formState.theme);
      applyPrimaryColor(formState.primaryColor);
      applyFontSize(formState.fontSize);

      setIsDirty(false);
      toast.success(t('settings.saveSuccess'));
    } catch {
      toast.error(t('settings.saveError'));
    } finally {
      setIsSaving(false);
    }
  }, [formState, store, i18n, t, updatePreferencesMutation]);

  const handleCancel = useCallback(async () => {
    setFormState({
      primaryColor: store.appearance.primaryColor,
      fontSize: store.appearance.fontSize,
      theme: store.appearance.theme,
      language: store.appearance.language
    });
    applyPrimaryColor(store.appearance.primaryColor);
    applyFontSize(store.appearance.fontSize);
    applyThemeMode(store.appearance.theme);
    if (store.appearance.language !== i18n.language) {
      await i18n.changeLanguage(store.appearance.language);
      document.documentElement.dir = getDirection(store.appearance.language);
      document.documentElement.lang = store.appearance.language;
    }
    setIsDirty(false);
  }, [store.appearance, i18n]);

  useBlocker({
    disabled: !shouldWarnOnLeave,
    enableBeforeUnload: false,
    shouldBlockFn: ({ current, next }) => {
      const nextSearch = next.search;
      const nextTab =
        nextSearch && typeof nextSearch === 'object'
          ? (nextSearch as Record<string, unknown>).tab
          : undefined;
      const isStayingInAppearance =
        current.pathname === next.pathname && nextTab === 'appearance';

      if (isStayingInAppearance) {
        return false;
      }

      const shouldLeave = window.confirm(t('settings.leaveWarning'));
      if (!shouldLeave) {
        return true;
      }

      handleCancel();
      return false;
    }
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
    handleSave,
    handleCancel
  };
}
