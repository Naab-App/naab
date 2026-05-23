import type { PickerContentBaseProps } from '@/@types/common/components/date-time-picker/picker-shared';
import { DateTimeInput } from '@/components/common/date-time-input/date-time-input';
import { cn } from '@/utils/common/cn';

interface MobileTabDateTimeInputProps {
  picker: PickerContentBaseProps;
  showDate: boolean;
  showTime: boolean;
  className?: string;
}

export function MobileTabDateTimeInput(props: MobileTabDateTimeInputProps) {
  if (!props.picker.showInput) return null;

  return (
    <DateTimeInput
      ref={props.picker.dateTimeInputRef}
      date={props.picker.dateTimePicker.selectedDate}
      hours={props.picker.dateTimePicker.hours}
      minutes={props.picker.dateTimePicker.minutes}
      onDateInput={props.picker.dateTimePicker.handleFlexibleDateInput}
      onTimeInput={props.picker.dateTimePicker.handleFlexibleTimeInput}
      onApply={props.picker.handleApply}
      onTimeNext={props.picker.handleTimeNext}
      dateError={props.picker.dateTimePicker.dateInputError}
      timeError={props.picker.dateTimePicker.timeInputError}
      autoFocus={false}
      showDate={props.showDate}
      showTime={props.showTime}
      direction={props.picker.direction}
      forceTextStart={props.picker.forceTextStart}
      className={cn('w-full', props.className)}
    />
  );
}
