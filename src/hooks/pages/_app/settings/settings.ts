import { useCallback, useEffect, useRef, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import type { SettingsTab } from '@/@types/pages/_app/settings';
import { useUnsavedChanges } from '@/hooks/common';
import {
  getDirection,
  type LanguagePreference,
  resolveLanguagePreference
} from '@/integrations/i18n/config';
import {
  type AppearanceFormSchema,
  appearanceFormSchema
} from '@/schemas/pages/_app/settings';
import {
  type FontSize,
  type SidebarPreference,
  type ThemeMode,
  useUserPreferencesStore
} from '@/stores/user-preferences';
import {
  applyFontSize,
  applyPrimaryColor,
  applyPrimaryColorWithTransition,
  applyReduceMotion,
  applyThemeMode,
  type ColorTransitionCoords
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
    hideNumbers: appearance.hideNumbers,
    openCommandPaletteOnType: appearance.openCommandPaletteOnType,
    reduceMotion: appearance.reduceMotion
  };
}

function areAppearanceValuesEqual(
  left: AppearanceFormSchema,
  right: AppearanceFormSchema
) {
  return (
    left.primaryColor === right.primaryColor &&
    left.fontSize === right.fontSize &&
    left.theme === right.theme &&
    left.language === right.language &&
    left.sidebar === right.sidebar &&
    left.hideNumbers === right.hideNumbers &&
    left.openCommandPaletteOnType === right.openCommandPaletteOnType &&
    left.reduceMotion === right.reduceMotion
  );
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
    default:
      return true;
  }
}

export function useSettings() {
  const { t, i18n } = useTranslation();
  const store = useUserPreferencesStore();
  const navigate = useNavigate();
  const { tab } = useSearch({ from: '/_app/settings' });
  const activeTab = tab ?? DEFAULT_SETTINGS_TAB;

  const [isSaving, setIsSaving] = useState(false);

  const appearanceDefaultsRef = useRef(getAppearanceDefaults(store.appearance));
  const savedSidebarLastOpenRef = useRef(store.appearance.sidebarLastOpen);
  const appearanceEntrySidebarOpenRef = useRef(
    resolveSidebarOpenState(
      store.appearance.sidebar,
      store.appearance.sidebarLastOpen
    )
  );

  const form = useForm({
    defaultValues: appearanceDefaultsRef.current,
    validators: {
      onChange: appearanceFormSchema
    }
  });

  const isDirty = useStore(form.store, (s) => {
    return !areAppearanceValuesEqual(s.values, appearanceDefaultsRef.current);
  });
  const formValues = useStore(form.store, (s) => s.values);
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

  useEffect(() => {
    if (activeTab !== 'appearance') {
      return;
    }

    const currentAppearance = useUserPreferencesStore.getState().appearance;
    const { sidebar, sidebarLastOpen } = currentAppearance;
    const defaults = getAppearanceDefaults(currentAppearance);
    appearanceDefaultsRef.current = defaults;
    form.update({ defaultValues: defaults });
    form.reset();

    savedSidebarLastOpenRef.current = sidebarLastOpen;
    appearanceEntrySidebarOpenRef.current = resolveSidebarOpenState(
      sidebar,
      sidebarLastOpen
    );
  }, [activeTab, form]);

  const handlePrimaryColorChange = useCallback(
    (color: string, coords?: ColorTransitionCoords) => {
      form.setFieldValue('primaryColor', color);
      applyPrimaryColorWithTransition(color, coords);
    },
    [form]
  );

  const handleFontSizeChange = useCallback(
    (fontSize: FontSize) => {
      form.setFieldValue('fontSize', fontSize);
      applyFontSize(fontSize);
    },
    [form]
  );

  const handleThemeChange = useCallback(
    (theme: ThemeMode) => {
      form.setFieldValue('theme', theme);
      applyThemeMode(theme);
    },
    [form]
  );

  const handleLanguageChange = useCallback(
    (language: LanguagePreference) => {
      form.setFieldValue('language', language);
      const resolved = resolveLanguagePreference(language);
      i18n.changeLanguage(resolved);
      document.documentElement.dir = getDirection(resolved);
      document.documentElement.lang = resolved;
    },
    [form, i18n]
  );

  const handleSidebarChange = useCallback(
    (sidebar: SidebarPreference) => {
      form.setFieldValue('sidebar', sidebar);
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
      form.setFieldValue('hideNumbers', hideNumbers);
      store.setAppearance({ hideNumbers });
    },
    [form, store]
  );

  const handleOpenCommandPaletteOnTypeChange = useCallback(
    (openCommandPaletteOnType: boolean) => {
      form.setFieldValue('openCommandPaletteOnType', openCommandPaletteOnType);
      store.setAppearance({ openCommandPaletteOnType });
    },
    [form, store]
  );

  const handleReduceMotionChange = useCallback(
    (reduceMotion: boolean) => {
      form.setFieldValue('reduceMotion', reduceMotion);
      store.setAppearance({ reduceMotion });
      applyReduceMotion(reduceMotion);
    },
    [form, store]
  );

  const handleSave = useCallback(async () => {
    setIsSaving(true);

    const values = formValues;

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
    applyReduceMotion(values.reduceMotion);

    const currentSidebarLastOpen =
      useUserPreferencesStore.getState().appearance.sidebarLastOpen;
    savedSidebarLastOpenRef.current = currentSidebarLastOpen;
    appearanceEntrySidebarOpenRef.current = resolveSidebarOpenState(
      values.sidebar,
      currentSidebarLastOpen
    );
    appearanceDefaultsRef.current = { ...values };
    form.update({ defaultValues: values });
    form.reset();
    setIsSaving(false);
    toast.success(t('settings.saveSuccess'));
  }, [formValues, form, store, i18n, t]);

  const handleCancel = useCallback(async () => {
    const defaults = { ...appearanceDefaultsRef.current };

    applyPrimaryColor(defaults.primaryColor);
    applyFontSize(defaults.fontSize);
    applyThemeMode(defaults.theme);
    applyReduceMotion(defaults.reduceMotion);

    const resolvedLanguage = resolveLanguagePreference(defaults.language);
    if (resolvedLanguage !== i18n.language) {
      await i18n.changeLanguage(resolvedLanguage);
      document.documentElement.dir = getDirection(resolvedLanguage);
      document.documentElement.lang = resolvedLanguage;
    }

    store.setAppearance({
      sidebar: defaults.sidebar,
      sidebarLastOpen: savedSidebarLastOpenRef.current,
      hideNumbers: defaults.hideNumbers,
      openCommandPaletteOnType: defaults.openCommandPaletteOnType,
      reduceMotion: defaults.reduceMotion
    });

    form.update({ defaultValues: defaults });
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
    formState: formValues,
    isDirty,
    isSaving,
    handlePrimaryColorChange,
    handleFontSizeChange,
    handleThemeChange,
    handleLanguageChange,
    handleSidebarChange,
    handleHideNumbersChange,
    handleOpenCommandPaletteOnTypeChange,
    handleReduceMotionChange,
    handleSave,
    handleCancel,
    unsavedChangesDialog
  };
}
