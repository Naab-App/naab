import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import type { ColorPickerSectionHook } from '@/hooks/pages/_app/settings/color-picker-section';

interface AddColorButtonPropsHook {
  colorPickerSection: ColorPickerSectionHook;
}

export function useAddColorButton(props: AddColorButtonPropsHook) {
  const { t } = useTranslation();

  const registerAddColorAnchor = useCallback(
    (element: HTMLElement | null) => {
      props.colorPickerSection.registerAnchorElement('add-new', element);
    },
    [props.colorPickerSection]
  );

  return {
    t,
    registerAddColorAnchor
  };
}
