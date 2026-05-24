import { useTranslation } from 'react-i18next';
import { PERIOD_OPTIONS } from '@/constants/pages/_app/dashboard';
import { CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { SensitiveSectionToggle } from '@/components/common/sensitive-section/sensitive-section-toggle';
import type { TotalVisitorsSectionControls } from '@/hooks/pages/_app/dashboard/total-visitors-section';

interface SectionHeaderProps {
  section: TotalVisitorsSectionControls;
}

export function SectionHeader(props: SectionHeaderProps) {
  const { t } = useTranslation();

  return (
    <CardHeader className="flex flex-row items-center justify-between gap-2 p-0">
      <CardTitle className="flex flex-col gap-y-0">
        <p className="text-base font-semibold text-text-primary">
          {t('dashboard.cashFlow.title')}
        </p>
        <p className="hidden text-xs font-normal text-text-tertiary md:block md:text-sm">
          {t('dashboard.cashFlow.subtitle')}
        </p>
      </CardTitle>
      <div className="flex items-center gap-1.5">
        <SensitiveSectionToggle hideNumbers={props.section.sensitiveNumbers} />
        <Select
          value={props.section.period}
          onValueChange={(value) => {
            if (value === 'weekly' || value === 'monthly') {
              props.section.handlePeriodChange(value);
            }
          }}
        >
          <SelectTrigger className="h-9 w-auto min-w-[90px] text-sm md:min-w-[120px]">
            <SelectValue />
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
