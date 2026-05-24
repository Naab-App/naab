import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ColorPickerSectionHook } from '@/hooks/pages/_app/settings/color-picker-section';
import {
  getColorPickerPreviewStyle,
  getForegroundOverrideToggleSwatchStyle
} from '@/hooks/pages/_app/settings/tab-appearance/color-picker-popover.logic';

interface ColorPickerPopoverPropsHook {
  colorPickerSection: ColorPickerSectionHook;
}

export function useColorPickerPopover(props: ColorPickerPopoverPropsHook) {
  const { t } = useTranslation();
  const foregroundOverrideLabel = t(
    `settings.appearance.systemColor.foregroundOverride.${props.colorPickerSection.foregroundOverride}`
  );
  const foregroundOverrideTooltip = t(
    'settings.appearance.systemColor.foregroundOverride.description',
    { mode: foregroundOverrideLabel }
  );

  const previewStyle = useMemo(
    () =>
      getColorPickerPreviewStyle(
        props.colorPickerSection.localColor,
        props.colorPickerSection.foregroundOverride
      ),
    [
      props.colorPickerSection.foregroundOverride,
      props.colorPickerSection.localColor
    ]
  );

  const toggleSwatchStyle = useMemo(
    () =>
      getForegroundOverrideToggleSwatchStyle(
        props.colorPickerSection.foregroundOverride
      ),
    [props.colorPickerSection.foregroundOverride]
  );

  return {
    colorPickerSection: props.colorPickerSection,
    foregroundOverrideTooltip,
    previewStyle,
    toggleSwatchStyle
  };
}
