import * as React from 'react';
import { useTranslation } from 'react-i18next';
import { DateTimePicker } from '@/components/common/date-time-picker/date-time-picker';
import { cn } from '@/utils/common/cn';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';

interface DatePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
  forceTextStart?: boolean;
}

export function DatePicker(props: DatePickerProps) {
  const { i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const formatDisplayDate = (date: Date | null) => {
    if (!date) return '';

    const tag = i18n.language === 'ar' ? 'ar-SA' : 'en-US';

    return date.toLocaleDateString(tag, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      ...withLatinNumeralsIfArabic(tag)
    });
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={props.disabled}
        onClick={() => {
          if (!props.disabled) setOpen(true);
        }}
        className={cn(
          'flex w-full cursor-pointer items-center justify-start rounded-lg border bg-background-base px-3 text-start text-sm transition-colors duration-150',
          'h-10 min-h-10',
          'hover:border-secondary-foreground hover:bg-secondary-hover',
          'focus-visible:border-border-dark focus-visible:outline-none focus-visible:hover:bg-background-base',
          props.error
            ? 'border-error/90 hover:border-error focus-visible:border-error'
            : 'border-border-default',
          props.value ? 'text-text-primary' : 'text-text-tertiary',
          props.disabled && 'pointer-events-none opacity-50',
          props.className
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          {props.value ? formatDisplayDate(props.value) : props.placeholder}
        </span>
      </button>
      <DateTimePicker
        value={props.value ?? null}
        onChange={props.onChange}
        open={open}
        onOpenChange={setOpen}
        triggerRef={triggerRef}
        mode="date"
        showDuration={false}
        forceTextStart={props.forceTextStart}
      />
    </>
  );
}
