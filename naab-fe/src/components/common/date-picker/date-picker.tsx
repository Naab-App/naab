import * as React from 'react';
import {
  type FlexibleParseResult,
  parseFlexibleDate
} from '@/schemas/common/date-time-picker';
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

function isSameCalendarDate(a: Date | null | undefined, b: Date | null) {
  if (!a || !b) return !a && !b;

  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function DatePicker(props: DatePickerProps) {
  const { i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const [isFocused, setIsFocused] = React.useState(false);
  const [draftValue, setDraftValue] = React.useState('');
  const [inputError, setInputError] = React.useState(false);
  const [previewDate, setPreviewDate] = React.useState<Date | null | undefined>(
    undefined
  );
  const triggerRef = React.useRef<HTMLInputElement>(null);

  const formatDisplayDate = React.useCallback(
    (date: Date | null) => {
      if (!date) return '';

      const tag = i18n.language === 'ar' ? 'ar-SA' : 'en-US';

      return date.toLocaleDateString(tag, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...withLatinNumeralsIfArabic(tag)
      });
    },
    [i18n.language]
  );

  const displayText = formatDisplayDate(props.value ?? null);
  const visibleValue = isFocused ? draftValue : displayText;
  const hasValue = visibleValue.length > 0;
  const pickerValue = previewDate === undefined ? props.value : previewDate;
  const isRtl = i18n.dir() === 'rtl';
  const textAlignment = props.forceTextStart
    ? 'text-start'
    : isRtl
      ? 'text-end'
      : 'text-start';

  React.useEffect(() => {
    if (!isFocused) {
      setDraftValue(displayText);
    }
  }, [displayText, isFocused]);

  const parseInput = React.useCallback(
    (input: string) =>
      parseFlexibleDate(input, previewDate ?? props.value ?? new Date()),
    [previewDate, props.value]
  );

  const previewInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseInput(input);
      if (!parsed) {
        return { ok: false };
      }

      setPreviewDate(parsed);

      return {
        ok: true,
        changed: !isSameCalendarDate(props.value, parsed)
      };
    },
    [parseInput, props.value]
  );

  const clearInput = React.useCallback(() => {
    const changed = props.value !== null && props.value !== undefined;
    setPreviewDate(undefined);
    if (changed) {
      props.onChange?.(null);
    }

    return changed;
  }, [props]);

  const commitInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseInput(input);
      if (!parsed) {
        setInputError(true);

        return { ok: false };
      }

      setInputError(false);
      setPreviewDate(undefined);
      const changed = !isSameCalendarDate(props.value, parsed);
      if (changed) {
        props.onChange?.(parsed);
      }

      return { ok: true, changed };
    },
    [parseInput, props]
  );

  const commitDraft = React.useCallback(() => {
    const trimmed = draftValue.trim();
    if (!trimmed) {
      const changed = clearInput();
      setInputError(false);

      return { ok: true, changed } as const;
    }

    return commitInput(trimmed);
  }, [clearInput, commitInput, draftValue]);

  const handleOpenChange = React.useCallback((nextOpen: boolean) => {
    setOpen(nextOpen);
    if (!nextOpen) {
      setPreviewDate(undefined);
    }
  }, []);

  const handlePickerChange = React.useCallback(
    (date: Date | null) => {
      setPreviewDate(undefined);
      props.onChange?.(date);
    },
    [props]
  );

  const handleBlur = React.useCallback(() => {
    setIsFocused(false);

    const trimmed = draftValue.trim();
    if (!trimmed) {
      clearInput();
      setInputError(false);

      return;
    }

    const result = commitInput(trimmed);
    setInputError(false);
    if (!result.ok) {
      setDraftValue(displayText);
      setPreviewDate(undefined);
    }
  }, [clearInput, commitInput, displayText, draftValue]);

  const handleFocus = React.useCallback(() => {
    setIsFocused(true);
    setDraftValue(displayText);
    setInputError(false);
    if (!props.disabled) {
      setOpen(true);
    }
  }, [displayText, props.disabled]);

  const handleChange = React.useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextValue = e.target.value;
      setDraftValue(nextValue);
      setInputError(false);

      const trimmed = nextValue.trim();
      if (trimmed) {
        previewInput(trimmed);
      }
    },
    [previewInput]
  );

  const handleKeyDownCapture = React.useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key !== 'Enter') return;

      const result = commitDraft();
      if (!result.ok || result.changed) {
        e.preventDefault();
        e.stopPropagation();
      }
    },
    [commitDraft]
  );

  const handleClick = React.useCallback(() => {
    if (!props.disabled) {
      setOpen(true);
    }
  }, [props.disabled]);

  return (
    <>
      <input
        ref={triggerRef}
        type="text"
        inputMode="text"
        autoComplete="off"
        spellCheck={false}
        disabled={props.disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-invalid={props.error || inputError || undefined}
        data-invalid={props.error || inputError || undefined}
        value={visibleValue}
        placeholder={props.placeholder}
        onFocus={handleFocus}
        onClick={handleClick}
        onChange={handleChange}
        onKeyDownCapture={handleKeyDownCapture}
        onBlur={handleBlur}
        className={cn(
          'w-full cursor-text rounded-lg border bg-background-base px-3 text-sm transition-colors duration-150 outline-none',
          'h-10 min-h-10',
          'hover:border-secondary-foreground hover:bg-secondary-hover',
          'focus-visible:border-border-dark focus-visible:outline-none focus-visible:hover:bg-background-base',
          props.error || inputError
            ? 'border-error/90 hover:border-error focus-visible:border-error'
            : 'border-border-default',
          hasValue ? 'text-text-primary' : 'text-text-tertiary',
          'placeholder:text-text-tertiary',
          textAlignment,
          props.disabled && 'opacity-50',
          props.className
        )}
      />
      <DateTimePicker
        value={pickerValue ?? null}
        onChange={handlePickerChange}
        open={open}
        onOpenChange={handleOpenChange}
        triggerRef={triggerRef}
        mode="date"
        showDuration={false}
        forceTextStart={props.forceTextStart}
        hideInput
      />
    </>
  );
}
