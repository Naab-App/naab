import type { DateTimePickerResultHook } from '@/hooks/common/date-time-picker';

export interface DurationInputProps {
  dateTimePicker: DateTimePickerResultHook;
  onPrev?: () => void;
  onApply?: () => void;
  hasError?: boolean;
  className?: string;
  direction?: 'ltr' | 'rtl';
}
