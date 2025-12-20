import { useTranslation } from 'react-i18next';

import { VISITOR_RANGE_OPTIONS, type VisitorsRange } from './constants';
import { CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

type HeaderProps = {
  activeRange: VisitorsRange;
  onRangeChange: (value: VisitorsRange) => void;
};

export function SectionHeader(props: HeaderProps) {
  const { t } = useTranslation();

  return (
    <CardHeader className="flex items-start justify-between flex-wrap gap-y-3">
      <CardTitle className="flex flex-col gap-y-0.5">
        <p className="text-text-primary text-base font-semibold">
          {t('dashboard.totalVisitors.title')}
        </p>
        <p className="text-text-tertiary text-sm font-normal">
          {t('dashboard.totalVisitors.subtitle')}
        </p>
      </CardTitle>
      <Select value={props.activeRange} onValueChange={props.onRangeChange}>
        <SelectTrigger className="w-35 h-9 text-sm">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {VISITOR_RANGE_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {t(option.labelKey as never)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </CardHeader>
  );
}
