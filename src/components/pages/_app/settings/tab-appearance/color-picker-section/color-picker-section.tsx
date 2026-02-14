import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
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
  const { settings } = props;
  const colorPickerSection = useColorPickerSection({
    value: settings.formState.primaryColor,
    onChange: settings.handlePrimaryColorChange,
    foregroundOverride: settings.formState.foregroundOverride,
    onForegroundOverrideChange: settings.handleForegroundOverrideChange
  });

  return (
    <AppearanceSection
      title={t('settings.appearance.systemColor.title')}
      description={t('settings.appearance.systemColor.description')}
    >
      <div
        ref={colorPickerSection.containerRef}
        className="relative flex items-center gap-x-2"
      >
        {COLOR_OPTIONS.map((color) => (
          <PresetSwatch
            key={color.value}
            presetSwatch={{
              color: color.value,
              label: color.label,
              isSelected:
                settings.formState.primaryColor.toLowerCase() ===
                  color.value.toLowerCase() &&
                (!colorPickerSection.isOpen ||
                  colorPickerSection.activeAnchorKey === null ||
                  colorPickerSection.activeAnchorKey === 'add-new'),
              onClick: (event) => {
                colorPickerSection.handlePresetColorClick(color.value, event);
              }
            }}
          />
        ))}
        {colorPickerSection.visibleCustomColors.map((customColor) => (
          <CustomSwatch
            key={customColor.anchorKey}
            customColor={customColor}
            isSelected={
              settings.formState.primaryColor.toLowerCase() ===
                customColor.color.toLowerCase() &&
              (!colorPickerSection.isOpen ||
                colorPickerSection.activeAnchorKey === null ||
                colorPickerSection.activeAnchorKey === 'add-new' ||
                colorPickerSection.activeAnchorKey === customColor.anchorKey)
            }
            colorPickerSection={colorPickerSection}
            starredTitle={t('settings.appearance.systemColor.starred')}
            customTitle={t('settings.appearance.systemColor.custom')}
            unstarTitle={t('settings.appearance.systemColor.unstar')}
            removeTitle={t('settings.appearance.systemColor.remove')}
          />
        ))}
        <AddColorButton colorPickerSection={colorPickerSection} />
        <ColorPickerPopover colorPickerSection={colorPickerSection} />
      </div>
    </AppearanceSection>
  );
}
