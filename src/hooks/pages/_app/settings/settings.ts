import { useCallback, useEffect, useState } from 'react';

import type {
  AppearanceSettings,
  SettingsTab
} from '@/@types/pages/_app/settings';
import {
  type LanguagePreference,
  getDirection,
  resolveLanguagePreference
} from '@/integrations/i18n/config';
import { useNavigate, useSearch } from '@tanstack/react-router';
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

export function useSettings() {
  const { t, i18n } = useTranslation();
  const store = useUserPreferencesStore();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/settings' });
  const activeTab = tab ?? DEFAULT_SETTINGS_TAB;

  const [isDirty, setIsDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const shouldWarnOnLeave = isDirty && activeTab === 'appearance';

  const [originalSidebar, setOriginalSidebar] = useState<SidebarPreference>(
    store.appearance.sidebar
  );
  const [originalSidebarLastOpen, setOriginalSidebarLastOpen] = useState(
    store.appearance.sidebarLastOpen
  );
  const [originalHideNumbers, setOriginalHideNumbers] = useState(
    store.appearance.hideNumbers
  );

  const [formState, setFormState] = useState<AppearanceSettings>({
    primaryColor: store.appearance.primaryColor,
    fontSize: store.appearance.fontSize,
    theme: store.appearance.theme,
    language: store.appearance.language,
    sidebar: store.appearance.sidebar,
    hideNumbers: store.appearance.hideNumbers
  });

  useEffect(() => {
    if (isDirty) {
      return;
    }
    setFormState({
      primaryColor: store.appearance.primaryColor,
      fontSize: store.appearance.fontSize,
      theme: store.appearance.theme,
      language: store.appearance.language,
      sidebar: store.appearance.sidebar,
      hideNumbers: store.appearance.hideNumbers
    });
    setOriginalSidebar(store.appearance.sidebar);
    setOriginalSidebarLastOpen(store.appearance.sidebarLastOpen);
    setOriginalHideNumbers(store.appearance.hideNumbers);
  }, [
    isDirty,
    store.appearance.primaryColor,
    store.appearance.fontSize,
    store.appearance.theme,
    store.appearance.language,
    store.appearance.sidebar,
    store.appearance.sidebarLastOpen,
    store.appearance.hideNumbers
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
    const hasChanges =
      formState.primaryColor !== store.appearance.primaryColor ||
      formState.fontSize !== store.appearance.fontSize ||
      formState.theme !== store.appearance.theme ||
      formState.language !== store.appearance.language ||
      formState.sidebar !== originalSidebar ||
      formState.hideNumbers !== originalHideNumbers;
    setIsDirty(hasChanges);
  }, [formState, store.appearance, originalSidebar, originalHideNumbers]);

  const handlePrimaryColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      setFormState((prev) => ({ ...prev, primaryColor: color }));
      applyPrimaryColorWithTransition(color, coords);
    },
    []
  );

  const handleFontSizeChange = useCallback((fontSize: FontSize) => {
    setFormState((prev) => ({ ...prev, fontSize }));
    applyFontSize(fontSize);
  }, []);

  const handleThemeChange = useCallback((theme: ThemeMode) => {
    setFormState((prev) => ({ ...prev, theme }));
    applyThemeMode(theme);
  }, []);

  const handleLanguageChange = useCallback(
    (language: LanguagePreference) => {
      setFormState((prev) => ({ ...prev, language }));
      const resolved = resolveLanguagePreference(language);
      i18n.changeLanguage(resolved);
      document.documentElement.dir = getDirection(resolved);
      document.documentElement.lang = resolved;
    },
    [i18n]
  );

  const handleSidebarChange = useCallback(
    (sidebar: SidebarPreference) => {
      setFormState((prev) => ({ ...prev, sidebar }));
      const nextAppearance: Parameters<typeof store.setAppearance>[0] = {
        sidebar
      };
      if (sidebar === 'open') {
        nextAppearance.sidebarLastOpen = true;
      } else if (sidebar === 'closed') {
        nextAppearance.sidebarLastOpen = false;
      } else if (sidebar === 'remember') {
        nextAppearance.sidebarLastOpen = originalSidebarLastOpen;
      }
      store.setAppearance(nextAppearance);
    },
    [store, originalSidebarLastOpen]
  );

  const handleHideNumbersChange = useCallback((hideNumbers: boolean) => {
    setFormState((prev) => ({ ...prev, hideNumbers }));
    store.setAppearance({ hideNumbers });
  }, [store]);

  const handleSave = useCallback(async () => {
    setIsSaving(true);

    const nextAppearance: Parameters<typeof store.setAppearance>[0] = {
      ...formState
    };
    if (formState.sidebar === 'open') {
      nextAppearance.sidebarLastOpen = true;
    } else if (formState.sidebar === 'closed') {
      nextAppearance.sidebarLastOpen = false;
    }

    store.setAppearance(nextAppearance);

    const resolvedLanguage = resolveLanguagePreference(formState.language);
    if (resolvedLanguage !== i18n.language) {
      await i18n.changeLanguage(resolvedLanguage);
      document.documentElement.dir = getDirection(resolvedLanguage);
      document.documentElement.lang = resolvedLanguage;
    }

    applyThemeMode(formState.theme);
    applyPrimaryColor(formState.primaryColor);
    applyFontSize(formState.fontSize);

    setOriginalSidebar(formState.sidebar);
    setOriginalSidebarLastOpen(store.appearance.sidebarLastOpen);
    setOriginalHideNumbers(formState.hideNumbers);
    setIsDirty(false);
    setIsSaving(false);
    toast.success(t('settings.saveSuccess'));
  }, [formState, store, i18n, t]);

  const handleCancel = useCallback(async () => {
    setFormState({
      primaryColor: store.appearance.primaryColor,
      fontSize: store.appearance.fontSize,
      theme: store.appearance.theme,
      language: store.appearance.language,
      sidebar: originalSidebar,
      hideNumbers: originalHideNumbers
    });
    applyPrimaryColor(store.appearance.primaryColor);
    applyFontSize(store.appearance.fontSize);
    applyThemeMode(store.appearance.theme);
    const resolvedLanguage = resolveLanguagePreference(store.appearance.language);
    if (resolvedLanguage !== i18n.language) {
      await i18n.changeLanguage(resolvedLanguage);
      document.documentElement.dir = getDirection(resolvedLanguage);
      document.documentElement.lang = resolvedLanguage;
    }
    store.setAppearance({
      sidebar: originalSidebar,
      sidebarLastOpen: originalSidebarLastOpen,
      hideNumbers: originalHideNumbers
    });
    setIsDirty(false);
  }, [store, originalSidebar, originalSidebarLastOpen, originalHideNumbers, i18n]);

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
