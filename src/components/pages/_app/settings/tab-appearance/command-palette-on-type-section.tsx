import { KeyboardIcon, ProhibitIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';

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

  const handleValueChange = (value: string | number | null) => {
    if (value) {
      props.onChange(value === 'enabled');
    }
  };

  return (
    <AppearanceSection
      title={t('settings.appearance.commandPaletteOnType.title')}
      description={t('settings.appearance.commandPaletteOnType.description')}
    >
      <Tabs value={currentValue} onValueChange={handleValueChange}>
        <TabsList>
          {COMMAND_PALETTE_ON_TYPE_OPTIONS.map((option) => (
            <TabsTab key={option.value} value={option.value}>
              <option.Icon className="size-4" weight="duotone" />
              <span>{t(option.labelKey)}</span>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
