import { FunnelIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';

type TimePeriod = 'day' | 'week' | 'month' | 'lifetime';

interface TimeFilterPopoverProps {
  period: TimePeriod;
  onPeriodChange: (period: TimePeriod) => void;
}

const PERIOD_OPTIONS: Array<{ value: TimePeriod; labelKey: string }> = [
  { value: 'day', labelKey: 'dashboard.popularTreatments.filter.lastDay' },
  { value: 'week', labelKey: 'dashboard.popularTreatments.filter.lastWeek' },
  { value: 'month', labelKey: 'dashboard.popularTreatments.filter.lastMonth' },
  {
    value: 'lifetime',
    labelKey: 'dashboard.popularTreatments.filter.lifetime'
  }
];

export function TimeFilterPopover(props: TimeFilterPopoverProps) {
  const { t } = useTranslation();

  return (
    <Combobox
      items={PERIOD_OPTIONS}
      value={props.period}
      onValueChange={(value) => props.onPeriodChange(value as TimePeriod)}
      getItemValue={(option) => option.value}
      getItemLabel={(option) => t(option.labelKey)}
      align="end"
      matchTriggerWidth={false}
      contentClassName="w-44"
      listClassName="p-1.5"
      itemClassName="rounded-md px-3 py-2"
      motionKey="time-filter-highlight"
      renderTrigger={() => (
        <Button
          variant="ghost"
          size="equal"
          className="size-8 text-text-tertiary hover:text-text-primary"
        >
          <FunnelIcon className="size-4" weight="bold" />
        </Button>
      )}
      renderOption={(option) => (
        <span className="relative z-10">{t(option.labelKey)}</span>
      )}
    />
  );
}
