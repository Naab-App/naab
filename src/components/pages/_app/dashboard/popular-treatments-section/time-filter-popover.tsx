import { useState } from 'react';

import { FunnelIcon } from '@phosphor-icons/react';
import { motion } from 'framer-motion';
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
  {
    value: 'lifetime',
    labelKey: 'dashboard.popularTreatments.filter.lifetime'
  }
];

export function TimeFilterPopover(props: TimeFilterPopoverProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const handleSelect = (value: TimePeriod) => {
    props.onPeriodChange(value);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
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
          {PERIOD_OPTIONS.map((option) => {
            const isSelected = props.period === option.value;
            return (
              <button
                key={option.value}
                type="button"
                className={cn(
                  'relative flex items-center rounded-md px-3 py-2 text-sm w-full text-start',
                  isSelected
                    ? 'text-primary font-medium'
                    : 'text-text-secondary hover:bg-background-muted'
                )}
                onClick={() => handleSelect(option.value)}
              >
                {isSelected && (
                  <motion.div
                    layoutId="time-filter-indicator"
                    className="absolute inset-0 rounded-md bg-primary/10"
                    transition={{
                      type: 'spring',
                      bounce: 0.15,
                      duration: 0.35
                    }}
                  />
                )}
                <span className="relative z-10">{t(option.labelKey)}</span>
              </button>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
