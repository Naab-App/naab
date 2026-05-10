import { KeyboardIcon, ProhibitIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceOptionPicker } from '@/components/pages/_app/settings/tab-appearance/appearance-option-picker';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';

interface CommandPaletteOnTypeSectionProps {
  value: boolean;
  onChange: (enabled: boolean) => void;
}

const COMMAND_PALETTE_ON_TYPE_OPTIONS = [
  {
    value: 'enabled',
    labelKey: 'settings.appearance.commandPaletteOnType.enabled',
    Icon: KeyboardIcon
  },
  {
    value: 'disabled',
    labelKey: 'settings.appearance.commandPaletteOnType.disabled',
    Icon: ProhibitIcon
  }
] as const;

export function CommandPaletteOnTypeSection(
  props: CommandPaletteOnTypeSectionProps
) {
  const { t } = useTranslation();
  const currentValue = props.value ? 'enabled' : 'disabled';

  const handleValueChange = (value: string) => {
    props.onChange(value === 'enabled');
  };

  const options = COMMAND_PALETTE_ON_TYPE_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    icon: <option.Icon className="size-4" weight="duotone" />
  }));

  return (
    <AppearanceSection
      title={t('settings.appearance.commandPaletteOnType.title')}
      description={t('settings.appearance.commandPaletteOnType.description')}
    >
      <AppearanceOptionPicker
        value={currentValue}
        onValueChange={handleValueChange}
        options={options}
      />
    </AppearanceSection>
  );
}
