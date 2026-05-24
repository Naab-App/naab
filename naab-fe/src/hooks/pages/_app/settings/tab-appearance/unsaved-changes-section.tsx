import { useCallback, useMemo } from 'react';
import { FastForwardIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppearancePickerOption } from '@/@types/pages/_app/settings/tab-appearance/appearance-option-picker';
import type { UnsavedChangesBehaviour } from '@/stores/user-preferences';

const UNSAVED_CHANGES_OPTIONS = [
  {
    value: 'ask',
    labelKey: 'settings.appearance.unsavedChangesBehaviour.ask',
    Icon: ShieldCheckIcon
  },
  {
    value: 'discard',
    labelKey: 'settings.appearance.unsavedChangesBehaviour.discard',
    Icon: FastForwardIcon
  }
] as const;

export interface UnsavedChangesSectionPropsHook {
  value: UnsavedChangesBehaviour;
  onChange: (behaviour: UnsavedChangesBehaviour) => void;
}

export function useUnsavedChangesSection(props: UnsavedChangesSectionPropsHook) {
  const { t } = useTranslation();

  const handleValueChange = useCallback(
    (value: string) => {
      props.onChange(value as UnsavedChangesBehaviour);
    },
    [props.onChange]
  );

  const options: AppearancePickerOption[] = useMemo(
    () =>
      UNSAVED_CHANGES_OPTIONS.map((option) => ({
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
