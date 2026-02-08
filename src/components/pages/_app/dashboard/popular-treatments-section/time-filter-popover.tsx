import { FunnelIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { TimePeriod } from '@/hooks/pages/_app/dashboard/popular-treatments-section';
import { cn } from '@/utils/common';

interface TimeFilterPopoverProps {
  period: TimePeriod;
  onPeriodChange: (period: TimePeriod) => void;
}

const PERIOD_OPTIONS: Array<{ value: TimePeriod; labelKey: string }> = [
  { value: 'day', labelKey: 'dashboard.popularTreatments.filter.lastDay' },
  { value: 'week', labelKey: 'dashboard.popularTreatments.filter.lastWeek' },
  { value: 'month', labelKey: 'dashboard.popularTreatments.filter.lastMonth' },
  { value: 'lifetime', labelKey: 'dashboard.popularTreatments.filter.lifetime' },
];

export function TimeFilterPopover(props: TimeFilterPopoverProps) {
  const { t } = useTranslation();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="equal"
          className="size-8 text-text-tertiary hover:text-text-primary"
        >
          <FunnelIcon className="size-4" weight="bold" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-44 p-1.5">
        <div className="flex flex-col gap-y-0.5">
          {PERIOD_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={cn(
                'flex items-center rounded-md px-3 py-2 text-sm transition-colors w-full text-start',
                props.period === option.value
                  ? 'bg-primary/10 text-primary font-medium'
                  : 'text-text-secondary hover:bg-background-muted'
              )}
              onClick={() => props.onPeriodChange(option.value)}
            >
              {t(option.labelKey)}
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
