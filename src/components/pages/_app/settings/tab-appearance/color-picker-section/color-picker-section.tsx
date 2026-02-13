import { useTranslation } from 'react-i18next';

import { COLOR_OPTIONS } from '@/constants/pages/_app/settings';
import { useColorPickerSection } from '@/hooks/pages/_app/settings';
import type {
  ColorTransitionCoords,
  ForegroundOverride
} from '@/utils/common/apply-preferences';

import { AppearanceSection } from '../appearance-section';
import { AddColorButton } from './add-color-button';
import { ColorPickerPopover } from './color-picker-popover';
import { CustomSwatch } from './custom-swatch';
import { PresetSwatch } from './preset-swatch';

interface ColorPickerSectionProps {
  value: string;
  onChange: (color: string, coords?: ColorTransitionCoords) => void;
  foregroundOverride: ForegroundOverride;
  onForegroundOverrideChange: (override: ForegroundOverride) => void;
}

export function ColorPickerSection(props: ColorPickerSectionProps) {
  const { t } = useTranslation();
  const colorPickerSection = useColorPickerSection({
    value: props.value,
    onChange: props.onChange,
    foregroundOverride: props.foregroundOverride,
    onForegroundOverrideChange: props.onForegroundOverrideChange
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
            color={color.value}
            label={color.label}
            isSelected={props.value.toLowerCase() === color.value.toLowerCase()}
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
              props.value.toLowerCase() === customColor.color.toLowerCase()
            }
            onClick={colorPickerSection.handleCustomColorClick}
            onRemove={colorPickerSection.handleRemoveCustomColor}
            onRegisterAnchor={colorPickerSection.registerAnchorElement}
            starredTitle={t('settings.appearance.systemColor.starred')}
            customTitle={t('settings.appearance.systemColor.custom')}
            unstarTitle={t('settings.appearance.systemColor.unstar')}
            removeTitle={t('settings.appearance.systemColor.remove')}
          />
        ))}
        <AddColorButton
          isCustomColorLimitReached={
            colorPickerSection.isCustomColorLimitReached
          }
          maxCustomColors={colorPickerSection.maxCustomColors}
          onClick={colorPickerSection.handleAddNewClick}
          onRegisterAnchor={colorPickerSection.registerAnchorElement}
        />
        <ColorPickerPopover
          isOpen={colorPickerSection.isOpen}
          anchorLeft={colorPickerSection.anchorPosition.left}
          localColor={colorPickerSection.localColor}
          editingStarredColor={colorPickerSection.editingStarredColor}
          isCurrentColorStarred={colorPickerSection.isCurrentColorStarred}
          foregroundOverride={colorPickerSection.foregroundOverride}
          onOpenChange={colorPickerSection.handleOpenChange}
          onColorChange={colorPickerSection.handleColorChange}
          onStarClick={colorPickerSection.handleStarClick}
          onForegroundOverrideToggle={
            colorPickerSection.handleForegroundOverrideToggle
          }
        />
      </div>
    </AppearanceSection>
  );
}
