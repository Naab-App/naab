import * as React from 'react';
import type { ActiveSegment } from '@/@types/common/components/age-picker/age-picker';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import { AgePickerDesktopContent } from '@/components/common/age-picker/age-picker-desktop-content';
import { useAgePicker } from '@/hooks/common/age-picker';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';
import { cn } from '@/utils/common/cn';
import { withLatinNumeralsIfArabic } from '@/utils/common/date-format';
import {
  type FloatingPickerPosition,
  getFloatingPickerPosition,
  resolveFloatingPickerDirection
} from '@/utils/common/floating-picker';

interface AgePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
  forceTextStart?: boolean;
}

const PICKER_HEIGHT_AGE = 480;
const PICKER_WIDTH_AGE = 296;

function formatAgePickerDisplay(date: Date | null, localeTag: string): string {
  if (!date) return '';

  return date.toLocaleDateString(localeTag, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...withLatinNumeralsIfArabic(localeTag)
  });
}

export function AgePicker(props: AgePickerProps) {
  const { i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);

  const direction = resolveFloatingPickerDirection(
    triggerRef?.current,
    i18n.dir() as 'ltr' | 'rtl'
  );

  const localeTag = i18n.language === 'ar' ? 'ar-SA' : 'en-US';

  const agePicker = useAgePicker({
    value: props.value ?? null,
    locale: localeTag,
    open
  });

  const [activeSegment, setActiveSegment] =
    React.useState<ActiveSegment>('monthDay');

  React.useEffect(() => {
    if (open) {
      setActiveSegment('monthDay');
    }
  }, [open]);

  const [isVisible, setIsVisible] = React.useState(false);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);

  React.useEffect(() => {
    if (open) {
      setIsVisible(true);
      setShouldAnimate(false);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setShouldAnimate(true);
        });
      });
    }
  }, [open]);

  const handleAnimationEnd = React.useCallback(
    (e: React.TransitionEvent) => {
      if (e.propertyName !== 'opacity') return;
      if (!open) {
        setIsVisible(false);
        setPosition(null);
      }
    },
    [open]
  );

  const pickerRef = React.useRef<HTMLDivElement>(null);
  const [position, setPosition] = React.useState<FloatingPickerPosition | null>(
    null
  );

  React.useLayoutEffect(() => {
    if (open) {
      const viewportPosition = getFloatingPickerPosition({
        triggerElement: triggerRef.current,
        pickerHeight: PICKER_HEIGHT_AGE,
        pickerWidth: PICKER_WIDTH_AGE
      });
      if (viewportPosition) {
        setPosition(viewportPosition);
      }
    }
  }, [open]);

  useHotkey(
    'Escape',
    () => {
      setOpen(false);
    },
    {
      enabled: open,
      preventDefault: true,
      stopPropagation: true,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  const handleBackdropClick = React.useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  const handleCancel = React.useCallback(() => {
    setOpen(false);
  }, [setOpen]);

  const handleApply = React.useCallback(() => {
    const finalDate = agePicker.getFinalDate();
    requestAnimationFrame(() => {
      props.onChange?.(finalDate);
      setOpen(false);
    });
  }, [agePicker, props.onChange, setOpen]);

  useDialogSubmit({
    open,
    onSubmit: handleApply,
    isDisabled: () => {
      const activeElement = document.activeElement;
      if (activeElement?.tagName === 'INPUT') return true;

      return false;
    }
  });

  const displayText = formatAgePickerDisplay(props.value ?? null, localeTag);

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
          {props.value ? displayText : props.placeholder}
        </span>
      </button>
      {isVisible && (
        <AgePickerDesktopContent
          open={open}
          shouldAnimate={shouldAnimate}
          position={position}
          direction={direction}
          agePicker={agePicker}
          activeSegment={activeSegment}
          onActiveSegmentChange={setActiveSegment}
          pickerRef={pickerRef}
          handleBackdropClick={handleBackdropClick}
          handleCancel={handleCancel}
          handleApply={handleApply}
          handleAnimationEnd={handleAnimationEnd}
          forceTextStart={props.forceTextStart}
        />
      )}
    </>
  );
}
