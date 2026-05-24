import { useCallback } from 'react';
import type {
  ColorPickerSectionHook,
  VisibleCustomColor
} from '@/hooks/pages/_app/settings/color-picker-section';
import { getContrastForeground } from '@/utils/common/apply-preferences';

interface CustomSwatchPropsHook {
  customColor: VisibleCustomColor;
  colorPickerSection: ColorPickerSectionHook;
}

export function useCustomSwatch(props: CustomSwatchPropsHook) {
  const isStarred = props.customColor.source === 'starred';
  const customSwatchForeground = getContrastForeground(props.customColor.color);

  const registerAnchor = useCallback(
    (element: HTMLElement | null) => {
      props.colorPickerSection.registerAnchorElement(
        props.customColor.anchorKey,
        element
      );
    },
    [props.colorPickerSection, props.customColor.anchorKey]
  );

  const handleClick = useCallback(
    (event: React.MouseEvent<HTMLButtonElement>) => {
      props.colorPickerSection.handleCustomColorClick(
        props.customColor,
        event
      );
    },
    [props.colorPickerSection, props.customColor]
  );

  return {
    isStarred,
    customSwatchForeground,
    registerAnchor,
    handleClick
  };
}
