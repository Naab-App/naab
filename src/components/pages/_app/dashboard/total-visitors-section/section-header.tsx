import type { CashFlowPeriod } from '@/api/dashboard/types';
import { useTranslation } from 'react-i18next';

import { PERIOD_OPTIONS } from './constants';
import { CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

interface SectionHeaderProps {
  period: CashFlowPeriod;
  onPeriodChange: (period: CashFlowPeriod) => void;
}

interface SectionHeaderComponentProps {
  props: SectionHeaderProps;
}

export function SectionHeader(componentProps: SectionHeaderComponentProps) {
  const { t } = useTranslation();

  return (
    <CardHeader className="flex flex-col sm:flex-row items-start justify-between gap-3">
      <CardTitle className="flex flex-col gap-y-0.5">
        <p className="text-text-primary text-sm md:text-base font-semibold">
          {t('dashboard.cashFlow.title' as never)}
        </p>
        <p className="text-text-tertiary text-xs md:text-sm font-normal">
          {t('dashboard.cashFlow.subtitle' as never)}
        </p>
      </CardTitle>
      <Select
        value={componentProps.props.period}
        onValueChange={(value) =>
          componentProps.props.onPeriodChange(value as CashFlowPeriod)
        }
      >
        <SelectTrigger className="h-8 w-full sm:w-auto min-w-[120px] text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {PERIOD_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {t(option.labelKey as never)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </CardHeader>
  );
}
