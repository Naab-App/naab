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
}

interface SectionHeaderComponentProps {
  props: SectionHeaderProps;
}

export function SectionHeader(componentProps: SectionHeaderComponentProps) {
  const { t } = useTranslation();

  return (
    <CardHeader className="flex items-start justify-between flex-wrap gap-y-3">
      <CardTitle className="flex flex-col gap-y-0.5">
        <p className="text-text-primary text-base font-semibold">
          {t('dashboard.cashFlow.title' as never)}
        </p>
        <p className="text-text-tertiary text-sm font-normal">
          {t('dashboard.cashFlow.subtitle' as never)}
        </p>
      </CardTitle>
      <Select
        value={componentProps.props.period}
        onValueChange={(value) =>
          componentProps.props.onPeriodChange(value as CashFlowPeriod)
        }
      >
        <SelectTrigger className="h-8 w-auto min-w-[120px] text-sm">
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
