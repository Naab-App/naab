import type { Icon } from '@phosphor-icons/react';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import {
  type BooleanAppearanceOption,
  useBooleanAppearanceOptionSection
} from '@/hooks/pages/_app/settings/tab-appearance/boolean-appearance-option-section';

interface BooleanAppearanceOptionSectionProps {
  value: boolean;
  onChange: (value: boolean) => void;
  keyPrefix: string;
  trueValue: string;
  options: readonly [BooleanAppearanceOption, BooleanAppearanceOption];
}

export function BooleanAppearanceOptionSection(
  props: BooleanAppearanceOptionSectionProps
) {
  const booleanAppearanceOptionSection =
    useBooleanAppearanceOptionSection(props);

  return (
    <SettingsDescriptionRow
      title={booleanAppearanceOptionSection.title}
      description={booleanAppearanceOptionSection.description}
      descriptionMobile={booleanAppearanceOptionSection.descriptionMobile}
    >
      <AppearanceOptionPicker
        value={booleanAppearanceOptionSection.pickerValue}
        onValueChange={booleanAppearanceOptionSection.handleValueChange}
        options={booleanAppearanceOptionSection.pickerOptions}
      />
    </SettingsDescriptionRow>
  );
}
