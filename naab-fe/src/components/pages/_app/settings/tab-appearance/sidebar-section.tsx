import {
  ClockCounterClockwiseIcon,
  RectangleIcon,
  SidebarSimpleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { AppearanceSection } from '@/components/pages/_app/settings/tab-appearance/appearance-section';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs';
import type { SidebarPreference } from '@/stores/user-preferences';

interface SidebarSectionProps {
  value: SidebarPreference;
  onChange: (sidebar: SidebarPreference) => void;
}

const SIDEBAR_OPTIONS = [
  {
    value: 'open',
    labelKey: 'settings.appearance.sidebar.open',
    Icon: SidebarSimpleIcon
  },
  {
    value: 'closed',
    labelKey: 'settings.appearance.sidebar.closed',
    Icon: RectangleIcon
  },
  {
    value: 'remember',
    labelKey: 'settings.appearance.sidebar.remember',
    Icon: ClockCounterClockwiseIcon
  }
] as const;

export function SidebarSection(props: SidebarSectionProps) {
  const { t } = useTranslation();
  const handleValueChange = (value: string | number | null) => {
    if (value) {
      props.onChange(value as SidebarPreference);
    }
  };

  return (
    <AppearanceSection
      title={t('settings.appearance.sidebar.title')}
      description={t('settings.appearance.sidebar.description')}
      descriptionMobile={t('settings.appearance.sidebar.descriptionMobile')}
    >
      <Tabs value={props.value} onValueChange={handleValueChange}>
        <TabsList>
          {SIDEBAR_OPTIONS.map((option) => (
            <TabsTab key={option.value} value={option.value}>
              <option.Icon className="size-4" weight="duotone" />
              <TruncateText className="min-w-0 text-inherit">
                {t(option.labelKey)}
              </TruncateText>
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </AppearanceSection>
  );
}
