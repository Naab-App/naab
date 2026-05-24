import { useTranslation } from 'react-i18next';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { AddColorButton } from '@/components/pages/_app/settings/tab-appearance/color-picker-section/add-color-button';
import { ColorPickerPopover } from '@/components/pages/_app/settings/tab-appearance/color-picker-section/color-picker-popover';
import { CustomSwatch } from '@/components/pages/_app/settings/tab-appearance/color-picker-section/custom-swatch';
import { PresetSwatch } from '@/components/pages/_app/settings/tab-appearance/color-picker-section/preset-swatch';
import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { useColorPickerSection } from '@/hooks/pages/_app/settings/color-picker-section';
import type { SettingsHook } from '@/hooks/pages/_app/settings/settings';

interface ColorPickerSectionProps {
  settings: SettingsHook;
}

export function ColorPickerSection(props: ColorPickerSectionProps) {
  const { t } = useTranslation();
  const colorPickerSection = useColorPickerSection({
    value: props.settings.formState.primaryColor,
    onChange: props.settings.handlePrimaryColorChange,
    foregroundOverride: props.settings.formState.foregroundOverride,
    onForegroundOverrideChange: props.settings.handleForegroundOverrideChange
  });

  return (
    <SettingsDescriptionRow
      title={t('settings.appearance.systemColor.title')}
      description={t('settings.appearance.systemColor.description')}
      descriptionMobile={t('settings.appearance.systemColor.descriptionMobile')}
    >
      <div
        ref={colorPickerSection.containerRef}
        className="relative flex items-center gap-x-2"
      >
        {COLOR_OPTIONS.map((color) => (
          <PresetSwatch
            key={color.value}
            color={color.value}
            isSelected={
              colorPickerSection.localColor.toLowerCase() ===
              color.value.toLowerCase()
            }
            onClick={(event) => {
              colorPickerSection.handlePresetColorClick(color.value, event);
            }}
          />
        ))}
        {colorPickerSection.visibleCustomColors.map((customColor) => (
          <CustomSwatch
            key={customColor.anchorKey}
            customColor={customColor}
            isSelected={
              colorPickerSection.localColor.toLowerCase() ===
              customColor.color.toLowerCase()
            }
            colorPickerSection={colorPickerSection}
          />
        ))}
        <AddColorButton colorPickerSection={colorPickerSection} />
        <ColorPickerPopover colorPickerSection={colorPickerSection} />
      </div>
    </SettingsDescriptionRow>
  );
}
