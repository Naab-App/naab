import type { CalendarView, RangeDays } from '@/@types/common/big-calendar';
import { useTranslation } from 'react-i18next';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

const RANGE_OPTIONS = [1, 2, 3, 4, 5, 6, 7] as const satisfies readonly RangeDays[];

export interface RangeDaysSelectProps {
  view: CalendarView;
  rangeDays: RangeDays;
  setRangeDays: (rangeDays: RangeDays) => void;
}

export function RangeDaysSelect(props: RangeDaysSelectProps) {
  const { t } = useTranslation();
  const daysLabel = t('bigCalendar.daysLabel');

  if (props.view !== 'range') {
    return null;
  }

  return (
    <Select
      value={String(props.rangeDays)}
      onValueChange={(value) => {
        const days = RANGE_OPTIONS.find((option) => String(option) === value);
        if (days !== undefined) {
          props.setRangeDays(days);
        }
      }}
    >
      <SelectTrigger className="w-24 text-sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {RANGE_OPTIONS.map((option) => (
          <SelectItem key={option} value={String(option)}>
            {option} {daysLabel}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
