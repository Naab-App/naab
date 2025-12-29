import type {
  ColorOption,
  FontSizeOption,
  LanguageOption,
  ThemeModeOption
} from '@/@types/pages/_app/settings';

export const COLOR_OPTIONS: ColorOption[] = [
  { value: '#2e6acd', label: 'Blue' },
  { value: '#dc2626', label: 'Red' },
  { value: '#ea580c', label: 'Orange' },
  { value: '#ca8a04', label: 'Yellow' },
  { value: '#16a34a', label: 'Green' },
  { value: '#0d9488', label: 'Teal' },
  { value: '#0891b2', label: 'Cyan' },
  { value: '#64748b', label: 'Slate' }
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
  }
];
