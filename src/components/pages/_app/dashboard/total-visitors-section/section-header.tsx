import type { ReactNode } from 'react';

import { useTranslation } from 'react-i18next';

import type { CashFlowPeriod } from '@/api/dashboard/types';
import { CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

import { PERIOD_OPTIONS } from './constants';

interface SectionHeaderProps {
  period: CashFlowPeriod;
  onPeriodChange: (period: CashFlowPeriod) => void;
  toggleSlot?: ReactNode;
}

export function SectionHeader(props: SectionHeaderProps) {
  const { t } = useTranslation();
  const selectedPeriodOption =
    PERIOD_OPTIONS.find((option) => option.value === props.period) ??
    PERIOD_OPTIONS[0];
  const selectedPeriodLabel = t(selectedPeriodOption.labelKey);

  return (
    <CardHeader className="flex flex-row items-center justify-between gap-2 p-0 md:p-0 !px-5">
      <CardTitle className="flex flex-col gap-y-0">
        <p className="text-text-primary text-base md:text-base font-semibold">
          {t('dashboard.cashFlow.title')}
        </p>
        <p className="text-text-tertiary text-xs md:text-sm font-normal hidden md:block">
          {t('dashboard.cashFlow.subtitle')}
        </p>
      </CardTitle>
      <div className="flex items-center gap-1.5">
        {props.toggleSlot}
        <Select
          value={props.period}
          onValueChange={(value) =>
            props.onPeriodChange(value as CashFlowPeriod)
          }
        >
          <SelectTrigger className="h-9 md:h-9 w-auto min-w-[90px] md:min-w-[120px] text-sm md:text-sm px-3 md:px-3">
            <SelectValue>{selectedPeriodLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {PERIOD_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {t(option.labelKey)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </CardHeader>
  );
}
