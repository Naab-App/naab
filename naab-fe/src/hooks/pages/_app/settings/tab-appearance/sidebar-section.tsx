import { useCallback, useMemo } from 'react';
import {
  ClockCounterClockwiseIcon,
  RectangleIcon,
  SidebarSimpleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppearancePickerOption } from '@/@types/pages/_app/settings/tab-appearance/appearance-option-picker';
import type { SidebarPreference } from '@/stores/user-preferences';

const SIDEBAR_OPTIONS = [
  {
    value: 'open',
    labelKey: 'settings.appearance.sidebar.open',
    Icon: SidebarSimpleIcon
  },
  {
    value: 'closed',
    labelKey: 'settings.appearance.sidebar.closed',
    Icon: RectangleIcon
  },
  {
    value: 'remember',
    labelKey: 'settings.appearance.sidebar.remember',
    Icon: ClockCounterClockwiseIcon
  }
] as const;

export interface SidebarSectionPropsHook {
  value: SidebarPreference;
  onChange: (sidebar: SidebarPreference) => void;
}

export function useSidebarSection(props: SidebarSectionPropsHook) {
  const { t } = useTranslation();

  const handleValueChange = useCallback(
    (value: string) => {
      props.onChange(value as SidebarPreference);
    },
    [props.onChange]
  );

  const options: AppearancePickerOption[] = useMemo(
    () =>
      SIDEBAR_OPTIONS.map((option) => ({
        value: option.value,
        label: t(option.labelKey),
        icon: <option.Icon className="size-4" weight="duotone" />
      })),
    [t]
  );

  return {
    t,
    handleValueChange,
    options
  };
}
