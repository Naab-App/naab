import * as React from 'react';
import {
  type FlexibleParseResult,
  parseFlexibleMonthDayInYear
} from '@/schemas/common/date-time-picker';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import { AgePickerDesktopContent } from '@/components/common/age-picker/age-picker-desktop-content';
import { YearPickerDesktopContent } from '@/components/common/age-picker/year-picker-desktop-content';
import { applyYearToDate, useAgePicker } from '@/hooks/common/age-picker';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';
import { cn } from '@/utils/common/cn';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';
import {
  type FloatingPickerPosition,
  getFloatingPickerPosition,
  resolveFloatingPickerDirection
} from '@/utils/common/floating-picker';

interface PickerInputTriggerProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  open: boolean;
  displayText: string;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  inputMode: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  direction: 'ltr' | 'rtl';
  forceTextStart?: boolean;
  onOpen: () => void;
  onPreviewInput: (input: string) => FlexibleParseResult;
  onCommitInput: (input: string) => FlexibleParseResult;
  onClearInput: () => boolean;
}

interface BaseAgePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
  forceTextStart?: boolean;
}

const PICKER_WIDTH = 296;
const MONTH_DAY_PICKER_HEIGHT = 396;
const YEAR_PICKER_HEIGHT = 348;

function isSameCalendarDate(a: Date | null | undefined, b: Date | null) {
  if (!a || !b) return !a && !b;

  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatMonthDayPickerDisplay(
  date: Date | null,
  localeTag: string
): string {
  if (!date) return '';

  return date.toLocaleDateString(localeTag, {
    month: 'short',
    day: 'numeric',
    ...withLatinNumeralsIfArabic(localeTag)
  });
}

function formatYearPickerDisplay(date: Date | null): string {
  if (!date) return '';

  return String(date.getFullYear());
}

function PickerInputTrigger(props: PickerInputTriggerProps) {
  const [isFocused, setIsFocused] = React.useState(false);
  const [draftValue, setDraftValue] = React.useState(props.displayText);
  const [inputError, setInputError] = React.useState(false);

  React.useEffect(() => {
    if (!isFocused) {
      setDraftValue(props.displayText);
    }
  }, [props.displayText, isFocused]);

  const visibleValue = isFocused ? draftValue : props.displayText;
  const hasValue = visibleValue.length > 0;
  const isRtl = props.direction === 'rtl';
  const textAlignment = props.forceTextStart
    ? 'text-start'
    : isRtl
      ? 'text-end'
      : 'text-start';

  const commitDraft = React.useCallback(() => {
    const trimmed = draftValue.trim();
    if (!trimmed) {
      const changed = props.onClearInput();
      setInputError(false);

      return { ok: true, changed } as const;
    }

    const result = props.onCommitInput(trimmed);
    setInputError(!result.ok);

    return result;
  }, [draftValue, props]);

  return (
    <input
      ref={props.inputRef}
      type="text"
      inputMode={props.inputMode}
      autoComplete="off"
      spellCheck={false}
      disabled={props.disabled}
      aria-haspopup="dialog"
      aria-expanded={props.open}
      aria-invalid={props.error || inputError || undefined}
      data-invalid={props.error || inputError || undefined}
      value={visibleValue}
      placeholder={props.placeholder}
      onFocus={() => {
        setIsFocused(true);
        setDraftValue(props.displayText);
        setInputError(false);
        if (!props.disabled) props.onOpen();
      }}
      onClick={() => {
        if (!props.disabled) props.onOpen();
      }}
      onChange={(e) => {
        const nextValue = e.target.value;
        setDraftValue(nextValue);
        setInputError(false);

        const trimmed = nextValue.trim();
        if (trimmed) {
          props.onPreviewInput(trimmed);
        }
      }}
      onKeyDownCapture={(e) => {
        if (e.key !== 'Enter') return;

        const result = commitDraft();
        if (!result.ok || result.changed) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onBlur={() => {
        setIsFocused(false);

        const trimmed = draftValue.trim();
        if (!trimmed) {
          props.onClearInput();
          setInputError(false);

          return;
        }

        const result = props.onCommitInput(trimmed);
        setInputError(false);
        if (!result.ok) {
          setDraftValue(props.displayText);
        }
      }}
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
  );
}

function useAgePickerOverlayState(params: {
  open: boolean;
  triggerRef: React.RefObject<HTMLElement | null>;
  pickerHeight: number;
  onClose: () => void;
}) {
  const [isVisible, setIsVisible] = React.useState(false);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<FloatingPickerPosition | null>(
    null
  );

  React.useEffect(() => {
    if (params.open) {
      setIsVisible(true);
      setShouldAnimate(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setShouldAnimate(true);
        });
      });
    }
  }, [params.open]);

  React.useLayoutEffect(() => {
    if (params.open) {
      const viewportPosition = getFloatingPickerPosition({
        triggerElement: params.triggerRef.current,
        pickerHeight: params.pickerHeight,
        pickerWidth: PICKER_WIDTH
      });
      if (viewportPosition) {
        setPosition(viewportPosition);
      }
    }
  }, [params.open, params.pickerHeight, params.triggerRef]);

  const handleAnimationEnd = React.useCallback(
    (e: React.TransitionEvent) => {
      if (e.propertyName !== 'opacity') return;
      if (!params.open) {
        setIsVisible(false);
        setPosition(null);
      }
    },
    [params.open]
  );

  useHotkey(
    'Escape',
    () => {
      params.onClose();
    },
    {
      enabled: params.open,
      preventDefault: true,
      stopPropagation: true,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  return {
    isVisible,
    shouldAnimate,
    pickerRef,
    position,
    handleAnimationEnd
  };
}

export function AgePicker(props: BaseAgePickerProps) {
  const { i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLInputElement>(null);

  const direction = resolveFloatingPickerDirection(
    triggerRef.current,
    i18n.dir() as 'ltr' | 'rtl'
  );
  const localeTag = i18n.language === 'ar' ? 'ar-SA' : 'en-US';
  const agePicker = useAgePicker({
    value: props.value ?? null,
    locale: localeTag,
    open
  });
  const overlayState = useAgePickerOverlayState({
    open,
    triggerRef,
    pickerHeight: MONTH_DAY_PICKER_HEIGHT,
    onClose: () => setOpen(false)
  });

  const handleCancel = React.useCallback(() => {
    setOpen(false);
  }, []);

  const handleApply = React.useCallback(() => {
    const finalDate = agePicker.getFinalDate();
    requestAnimationFrame(() => {
      props.onChange?.(finalDate);
      setOpen(false);
    });
  }, [agePicker, props.onChange]);

  useDialogSubmit({
    open,
    onSubmit: handleApply,
    isDisabled: () => {
      const activeElement = document.activeElement;
      if (activeElement?.tagName === 'INPUT') return true;

      return false;
    }
  });

  const displayText = formatMonthDayPickerDisplay(
    props.value ?? null,
    localeTag
  );
  const handlePreviewInput = React.useCallback(
    (input: string) => agePicker.handleFlexibleMonthDayInput(input),
    [agePicker]
  );
  const handleCommitInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const parsed = parseFlexibleMonthDayInYear(
        input,
        agePicker.lockedYear,
        agePicker.currentMonth
      );
      if (!parsed || parsed.getFullYear() !== agePicker.lockedYear) {
        return { ok: false };
      }

      agePicker.handleFlexibleMonthDayInput(input);

      const changed = !isSameCalendarDate(props.value, parsed);
      if (changed) {
        props.onChange?.(parsed);
      }

      return { ok: true, changed };
    },
    [agePicker, props]
  );
  const handleClearInput = React.useCallback(() => {
    const changed = props.value !== null && props.value !== undefined;
    if (changed) {
      props.onChange?.(null);
    }

    return changed;
  }, [props]);

  return (
    <>
      <PickerInputTrigger
        inputRef={triggerRef}
        open={open}
        displayText={displayText}
        placeholder={props.placeholder}
        disabled={props.disabled}
        error={props.error}
        className={props.className}
        inputMode="text"
        direction={direction}
        forceTextStart={props.forceTextStart}
        onOpen={() => setOpen(true)}
        onPreviewInput={handlePreviewInput}
        onCommitInput={handleCommitInput}
        onClearInput={handleClearInput}
      />
      {overlayState.isVisible && (
        <AgePickerDesktopContent
          open={open}
          shouldAnimate={overlayState.shouldAnimate}
          position={overlayState.position}
          direction={direction}
          agePicker={agePicker}
          pickerRef={overlayState.pickerRef}
          handleBackdropClick={handleCancel}
          handleCancel={handleCancel}
          handleApply={handleApply}
          handleAnimationEnd={overlayState.handleAnimationEnd}
        />
      )}
    </>
  );
}

export function YearPicker(props: BaseAgePickerProps) {
  const { i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLInputElement>(null);

  const direction = resolveFloatingPickerDirection(
    triggerRef.current,
    i18n.dir() as 'ltr' | 'rtl'
  );
  const localeTag = i18n.language === 'ar' ? 'ar-SA' : 'en-US';
  const agePicker = useAgePicker({
    value: props.value ?? null,
    locale: localeTag,
    open
  });
  const overlayState = useAgePickerOverlayState({
    open,
    triggerRef,
    pickerHeight: YEAR_PICKER_HEIGHT,
    onClose: () => setOpen(false)
  });

  const handleCancel = React.useCallback(() => {
    setOpen(false);
  }, []);

  const handleApply = React.useCallback(() => {
    const finalDate = agePicker.getFinalDate();
    requestAnimationFrame(() => {
      props.onChange?.(finalDate);
      setOpen(false);
    });
  }, [agePicker, props.onChange]);

  useDialogSubmit({
    open,
    onSubmit: handleApply,
    isDisabled: () => {
      const activeElement = document.activeElement;
      if (activeElement?.tagName === 'INPUT') return true;

      return false;
    }
  });

  const displayText = formatYearPickerDisplay(props.value ?? null);
  const handleCommitInput = React.useCallback(
    (input: string): FlexibleParseResult => {
      const trimmed = input.trim();
      if (!/^\d{4}$/.test(trimmed)) {
        return { ok: false };
      }

      const year = parseInt(trimmed, 10);
      const parsed = applyYearToDate(props.value ?? null, year);
      if (!parsed) {
        return { ok: false };
      }

      agePicker.handleFlexibleYearInput(trimmed);

      const changed = !isSameCalendarDate(props.value, parsed);
      if (changed) {
        props.onChange?.(parsed);
      }

      return { ok: true, changed };
    },
    [agePicker, props]
  );
  const handleClearInput = React.useCallback(() => {
    const changed = props.value !== null && props.value !== undefined;
    if (changed) {
      props.onChange?.(null);
    }

    return changed;
  }, [props]);

  return (
    <>
      <PickerInputTrigger
        inputRef={triggerRef}
        open={open}
        displayText={displayText}
        placeholder={props.placeholder}
        disabled={props.disabled}
        error={props.error}
        className={props.className}
        inputMode="numeric"
        direction={direction}
        forceTextStart={props.forceTextStart}
        onOpen={() => setOpen(true)}
        onPreviewInput={agePicker.handleFlexibleYearInput}
        onCommitInput={handleCommitInput}
        onClearInput={handleClearInput}
      />
      {overlayState.isVisible && (
        <YearPickerDesktopContent
          open={open}
          shouldAnimate={overlayState.shouldAnimate}
          position={overlayState.position}
          direction={direction}
          agePicker={agePicker}
          pickerRef={overlayState.pickerRef}
          handleBackdropClick={handleCancel}
          handleCancel={handleCancel}
          handleApply={handleApply}
          handleAnimationEnd={overlayState.handleAnimationEnd}
        />
      )}
    </>
  );
}
