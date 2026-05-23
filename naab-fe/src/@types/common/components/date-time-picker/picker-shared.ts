import type * as React from 'react';
import type { DateTimePickerResultHook } from '@/hooks/common/date-time-picker';
import type { LocalizedMessage } from '@/utils/common/localized-message';

export interface DateTimeInputHandle {
  focusTime: () => void;
  focusDate: () => void;
}

export interface DurationInputHandle {
  focus: () => void;
}

export interface PickerContentBaseProps {
  direction: 'ltr' | 'rtl';
  includesDate: boolean;
  includesTime: boolean;
  showInput: boolean;
  showDuration: boolean;
  dateTimePicker: DateTimePickerResultHook;
  dateTimeInputRef: React.RefObject<DateTimeInputHandle | null>;
  durationInputRef: React.RefObject<DurationInputHandle | null>;
  handleTimeNext: () => void;
  handleDurationPrev: () => void;
  handleCancel: () => void;
  handleApply: () => void;
  isDurationMissing: boolean;
  isChecking: boolean;
  conflictError: LocalizedMessage | null;
  forceTextStart?: boolean;
}
