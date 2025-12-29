import { useCallback, useEffect, useState } from 'react';

import type {
  AppearanceSettings,
  SettingsTab
} from '@/@types/pages/_app/settings';
import { type Locale, getDirection } from '@/integrations/i18n/config';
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

export type SettingsHook = ReturnType<typeof useSettings>;

export function useSettings() {
  const { t, i18n } = useTranslation();
  const store = useUserPreferencesStore();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');
  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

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
    if (!isDirty || activeTab !== 'appearance') {
      return;
    }

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = t('settings.leaveWarning');
      return t('settings.leaveWarning');
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [activeTab, isDirty, t]);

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
    setIsDirty(false);
  }, [store.appearance]);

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
