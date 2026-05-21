import { FastForwardIcon, ShieldCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import type { UnsavedChangesBehaviour } from '@/stores/user-preferences';

interface UnsavedChangesSectionProps {
  value: UnsavedChangesBehaviour;
  onChange: (behaviour: UnsavedChangesBehaviour) => void;
}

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

export function UnsavedChangesSection(props: UnsavedChangesSectionProps) {
  const { t } = useTranslation();

  const handleValueChange = (value: string | number | null) => {
    if (value) {
      props.onChange(value as UnsavedChangesBehaviour);
    }
  };

  return (
    <AppearanceSection
      title={t('settings.appearance.unsavedChangesBehaviour.title')}
      description={t('settings.appearance.unsavedChangesBehaviour.description')}
      descriptionMobile={t(
        'settings.appearance.unsavedChangesBehaviour.descriptionMobile'
      )}
    >
      <Tabs value={props.value} onValueChange={handleValueChange}>
        <TabsList>
          {UNSAVED_CHANGES_OPTIONS.map((option) => (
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
