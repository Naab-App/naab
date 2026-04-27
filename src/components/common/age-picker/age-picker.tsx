import * as React from 'react';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import { AgePickerDesktopContent } from '@/components/common/age-picker/age-picker-desktop-content';
import { YearPickerDesktopContent } from '@/components/common/age-picker/year-picker-desktop-content';
import { useAgePicker } from '@/hooks/common/age-picker';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';
import { cn } from '@/utils/common/cn';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';
import {
  type FloatingPickerPosition,
  getFloatingPickerPosition,
  resolveFloatingPickerDirection
} from '@/utils/common/floating-picker';

interface PickerTriggerProps {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  open: boolean;
  displayText: string;
  placeholder?: string;
  disabled?: boolean;
  error?: boolean;
  className?: string;
  onOpen: () => void;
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
const MONTH_DAY_PICKER_HEIGHT = 440;
const YEAR_PICKER_HEIGHT = 392;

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

function PickerTrigger(props: PickerTriggerProps) {
  const hasValue = props.displayText.length > 0;

  return (
    <button
      ref={props.buttonRef}
      type="button"
      disabled={props.disabled}
      aria-haspopup="dialog"
      aria-expanded={props.open}
      onClick={() => {
        if (!props.disabled) props.onOpen();
      }}
      className={cn(
        'flex w-full cursor-pointer items-center justify-start rounded-lg border bg-background-base px-3 text-start text-sm transition-colors duration-150',
        'h-10 min-h-10',
        'hover:border-secondary-foreground hover:bg-secondary-hover',
        'focus-visible:border-border-dark focus-visible:outline-none focus-visible:hover:bg-background-base',
        props.error
          ? 'border-error/90 hover:border-error focus-visible:border-error'
          : 'border-border-default',
        hasValue ? 'text-text-primary' : 'text-text-tertiary',
        props.disabled && 'pointer-events-none opacity-50',
        props.className
      )}
    >
      <span className="min-w-0 flex-1 truncate">
        {hasValue ? props.displayText : props.placeholder}
      </span>
    </button>
  );
}

function useAgePickerOverlayState(params: {
  open: boolean;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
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
  const triggerRef = React.useRef<HTMLButtonElement>(null);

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

  return (
    <>
      <PickerTrigger
        buttonRef={triggerRef}
        open={open}
        displayText={displayText}
        placeholder={props.placeholder}
        disabled={props.disabled}
        error={props.error}
        className={props.className}
        onOpen={() => setOpen(true)}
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
          forceTextStart={props.forceTextStart}
        />
      )}
    </>
  );
}

export function YearPicker(props: BaseAgePickerProps) {
  const { i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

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

  return (
    <>
      <PickerTrigger
        buttonRef={triggerRef}
        open={open}
        displayText={displayText}
        placeholder={props.placeholder}
        disabled={props.disabled}
        error={props.error}
        className={props.className}
        onOpen={() => setOpen(true)}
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
          forceTextStart={props.forceTextStart}
        />
      )}
    </>
  );
}
