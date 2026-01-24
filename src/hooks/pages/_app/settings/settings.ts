import { useCallback, useEffect, useState } from 'react';

import type {
  AppearanceSettings,
  SettingsTab
} from '@/@types/pages/_app/settings';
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

  const checkDirty = useCallback(
    (newState: AppearanceSettings) => {
      const hasChanges =
        newState.primaryColor !== store.appearance.primaryColor ||
        newState.fontSize !== store.appearance.fontSize ||
        newState.theme !== store.appearance.theme ||
        newState.language !== store.appearance.language;
      setIsDirty(hasChanges);
    },
    [store.appearance]
  );

  const handlePrimaryColorChange = useCallback(
    (color: string) => {
      const newState = { ...formState, primaryColor: color };
      setFormState(newState);
      checkDirty(newState);
      applyPrimaryColor(color);
    },
    [formState, checkDirty]
  );

  const handleFontSizeChange = useCallback(
    (fontSize: FontSize) => {
      const newState = { ...formState, fontSize };
      setFormState(newState);
      checkDirty(newState);
    },
    [formState, checkDirty]
  );

  const handleThemeChange = useCallback(
    (theme: ThemeMode) => {
      const newState = { ...formState, theme };
      setFormState(newState);
      checkDirty(newState);
    },
    [formState, checkDirty]
  );

  const handleLanguageChange = useCallback(
    (language: Locale) => {
      const newState = { ...formState, language };
      setFormState(newState);
      checkDirty(newState);
    },
    [formState, checkDirty]
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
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
  }, [formState, store, i18n, t]);

  const handleCancel = useCallback(() => {
    setFormState({
      primaryColor: store.appearance.primaryColor,
      fontSize: store.appearance.fontSize,
      theme: store.appearance.theme,
      language: store.appearance.language
    });
    applyPrimaryColor(store.appearance.primaryColor);
    setIsDirty(false);
  }, [store.appearance]);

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
      navigate({ to: '/settings', search: (prev) => ({ ...prev, tab: nextTab }) });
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
