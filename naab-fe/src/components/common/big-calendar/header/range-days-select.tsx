import type { RangeDays } from '@/@types/common/big-calendar';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { RangeDaysSelectProps } from '@/@types/common/components/big-calendar/header/range-days-select';

const RANGE_OPTIONS: RangeDays[] = [1, 2, 3, 4, 5, 6, 7];

export function RangeDaysSelect(props: RangeDaysSelectProps) {
  const { t } = useTranslation();

  if (props.view !== 'range') return null;

  return (
    <Select
      value={String(props.rangeDays)}
      onValueChange={(value) => props.setRangeDays(Number(value) as RangeDays)}
    >
      <SelectTrigger className="w-24 text-sm">
        <SelectValue>
          {props.rangeDays} {t('bigCalendar.daysLabel')}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {RANGE_OPTIONS.map((option) => (
          <SelectItem key={option} value={String(option)}>
            {option} {t('bigCalendar.daysLabel')}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
