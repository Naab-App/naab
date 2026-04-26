import type { AgePickerResultHook } from '@/hooks/common/age-picker';
import type { DateTimePickerResultHook } from '@/hooks/common/date-time-picker';

export type CalendarPickerModel =
  | DateTimePickerResultHook
  | AgePickerResultHook;
