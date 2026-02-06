import { MonitorIcon } from '@phosphor-icons/react';

import type {
  ColorOption,
  FontSizeOption,
  LanguageOption,
  ThemeModeOption
} from '@/@types/pages/_app/settings';

export const COLOR_OPTIONS: ColorOption[] = [
  { value: '#2e6acd', label: 'Blue' },
  { value: '#0891b2', label: 'Cyan' },
  { value: '#0d9488', label: 'Teal' }
];

export const FONT_SIZE_OPTIONS: FontSizeOption[] = [
  { value: 'small', labelKey: 'settings.appearance.fontSize.small' },
  { value: 'medium', labelKey: 'settings.appearance.fontSize.medium' },
  { value: 'large', labelKey: 'settings.appearance.fontSize.large' }
];

export const THEME_MODE_OPTIONS: ThemeModeOption[] = [
  {
    value: 'light',
    labelKey: 'settings.appearance.themeMode.light',
    descriptionKey: 'settings.appearance.themeMode.lightDescription'
  },
  {
    value: 'dark',
    labelKey: 'settings.appearance.themeMode.dark',
    descriptionKey: 'settings.appearance.themeMode.darkDescription'
  },
  {
    value: 'system',
    labelKey: 'settings.appearance.themeMode.system',
    descriptionKey: 'settings.appearance.themeMode.systemDescription'
  }
];

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    value: 'ar',
    labelKey: 'common.language.arabic',
    nativeLabel: 'العربية',
    countryCode: 'SA'
  },
  {
    value: 'en',
    labelKey: 'common.language.english',
    nativeLabel: 'English',
    countryCode: 'GB'
  },
  {
    value: 'system',
    labelKey: 'settings.appearance.language.system',
    nativeLabel: '',
    icon: MonitorIcon
  }
];
