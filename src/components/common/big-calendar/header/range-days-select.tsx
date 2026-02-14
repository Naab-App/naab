import type { RangeDays } from '@/@types/common/big-calendar';
import { useTranslation } from 'react-i18next';
import { useCalendarContext } from '@/components/common/big-calendar/calendar-context';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';

const RANGE_OPTIONS: RangeDays[] = [1, 2, 3, 4, 5, 6, 7];

export function RangeDaysSelect() {
  const { t } = useTranslation();
  const calendar = useCalendarContext();

  if (calendar.view !== 'range') return null;

  return (
    <Select
      value={String(calendar.rangeDays)}
      onValueChange={(value) =>
        calendar.setRangeDays(Number(value) as RangeDays)
      }
    >
      <SelectTrigger className="w-24 text-sm">
        <SelectValue>
          {calendar.rangeDays} {t('bigCalendar.daysLabel')}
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
