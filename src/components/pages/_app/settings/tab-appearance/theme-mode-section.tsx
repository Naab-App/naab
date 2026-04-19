import { MonitorIcon, MoonIcon, SunIcon } from '@phosphor-icons/react';
import type { ThemeMode } from '@/stores/user-preferences';

interface ThemeModeSectionProps {
  value: ThemeMode;
  onChange: (theme: ThemeMode) => void;
}

const THEME_ICONS: Record<string, typeof SunIcon> = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon
};
