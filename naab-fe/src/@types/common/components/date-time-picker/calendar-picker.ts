import type { DateTimePickerCalendarModel } from '@/@types/common/components/date-time-picker/date-time-picker-calendar-model';

export interface CalendarPickerProps {
  dateTimePicker: DateTimePickerCalendarModel;
  direction?: 'ltr' | 'rtl';
  lockYear?: number;
  monthHeaderLabel?: string;
}
