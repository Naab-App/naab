import type { ReactNode } from 'react';
import type { CashFlowPeriod } from '@/lib/convex/data/dashboard';
import { useTranslation } from 'react-i18next';
import { PERIOD_OPTIONS } from '@/components/pages/_app/dashboard/total-visitors-section/constants';
import { CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { TotalVisitorsSectionState } from '@/hooks/pages/_app/dashboard/total-visitors-section';

interface SectionHeaderProps {
  section: TotalVisitorsSectionState;
  toggleSlot?: ReactNode;
}

export function SectionHeader(props: SectionHeaderProps) {
  const { t } = useTranslation();
  const selectedPeriodOption =
    PERIOD_OPTIONS.find((option) => option.value === props.section.period) ??
    PERIOD_OPTIONS[0];
  const selectedPeriodLabel = t(selectedPeriodOption.labelKey);

  return (
    <CardHeader className="flex flex-row items-center justify-between gap-2 p-0 md:p-0">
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
          value={props.section.period}
          onValueChange={(value) =>
            props.section.handlePeriodChange(value as CashFlowPeriod)
          }
        >
          <SelectTrigger className="h-9 md:h-9 w-auto min-w-[90px] md:min-w-[120px] text-sm md:text-sm px-3 md:px-3">
            <SelectValue>{selectedPeriodLabel}</SelectValue>
          </SelectTrigger>
          <SelectContent align="end" sideOffset={4}>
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
