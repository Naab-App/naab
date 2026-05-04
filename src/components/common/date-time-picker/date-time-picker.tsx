import * as React from 'react';
import type {
  ConflictCheckParams,
  DateTimePickerMode
} from '@/@types/common/components/date-time-picker/date-time-picker';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useTranslation } from 'react-i18next';
import { PickerDesktopContent } from '@/components/common/date-time-picker/picker-desktop-content';
import { PickerMobileContent } from '@/components/common/date-time-picker/picker-mobile-content';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useDateTimePicker } from '@/hooks/common/date-time-picker';
import { useDialogSubmit } from '@/hooks/common/dialog-submit';
import {
  type FloatingPickerPosition,
  getFloatingPickerPosition,
  resolveFloatingPickerDirection
} from '@/utils/common/floating-picker';
import type { LocalizedMessage } from '@/utils/common/localized-message';

export type { ConflictCheckParams } from '@/@types/common/components/date-time-picker/date-time-picker';

interface DateTimePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  duration?: number;
  defaultDuration?: number;
  onDurationChange?: (minutes: number) => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  mode?: DateTimePickerMode;
  showDuration?: boolean;
  hideInput?: boolean;
  onBeforeApply?: (
    params: ConflictCheckParams
  ) => Promise<LocalizedMessage | null>;
  forceTextStart?: boolean;
}

const PICKER_HEIGHT_DATETIME = 480;
const PICKER_HEIGHT_DATE = 380;
const PICKER_HEIGHT_TIME = 340;
const PICKER_WIDTH_DATETIME = 504;
const PICKER_WIDTH_DATE = 296;
const PICKER_WIDTH_TIME = 296;

export function DateTimePicker(props: DateTimePickerProps) {
  const {
    value,
    onChange,
    open,
    onOpenChange,
    duration,
    defaultDuration = 30,
    onDurationChange,
    triggerRef,
    className,
    mode: modeProp,
    showDuration: showDurationProp,
    hideInput = false,
    onBeforeApply,
    forceTextStart
  } = props;
  const { i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const direction = resolveFloatingPickerDirection(
    triggerRef?.current,
    i18n.dir() as 'ltr' | 'rtl'
  );
  const mode = modeProp ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';
  const showDuration = (showDurationProp ?? true) && includesTime;
  const showInput = !hideInput && (includesDate || includesTime);
  const [isVisible, setIsVisible] = React.useState(false);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const [isChecking, setIsChecking] = React.useState(false);
  const [conflictError, setConflictError] =
    React.useState<LocalizedMessage | null>(null);

  React.useEffect(() => {
    if (open) {
      setIsVisible(true);
      setShouldAnimate(false);
      setConflictError(null);
      setIsChecking(false);

      const animationFrameId = window.requestAnimationFrame(() => {
        setShouldAnimate(true);
      });

      return () => {
        window.cancelAnimationFrame(animationFrameId);
      };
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
  const durationInputRef = React.useRef<{ focus: () => void }>(null);
  const dateTimeInputRef = React.useRef<{
    focusTime: () => void;
    focusDate: () => void;
  }>(null);
  const [position, setPosition] = React.useState<FloatingPickerPosition | null>(
    null
  );

  const dateTimePicker = useDateTimePicker({
    value,
    onChange,
    duration,
    defaultDuration: showDuration ? defaultDuration : undefined,
    locale: i18n.language === 'ar' ? 'ar-SA' : 'en-US',
    mode,
    open
  });

  React.useLayoutEffect(() => {
    if (open) {
      const pickerHeight =
        mode === 'date'
          ? PICKER_HEIGHT_DATE
          : mode === 'time'
            ? PICKER_HEIGHT_TIME
            : PICKER_HEIGHT_DATETIME;
      const pickerWidth =
        mode === 'date'
          ? PICKER_WIDTH_DATE
          : mode === 'time'
            ? PICKER_WIDTH_TIME
            : showDuration
              ? PICKER_WIDTH_DATETIME
              : PICKER_WIDTH_DATE;

      const viewportPosition = getFloatingPickerPosition({
        triggerElement: triggerRef?.current,
        pickerHeight,
        pickerWidth
      });
      if (viewportPosition) {
        setPosition(viewportPosition);
      }
    }
  }, [open, triggerRef, mode, showDuration]);

  useHotkey(
    'Escape',
    () => {
      if (isChecking) return;
      setConflictError(null);
      onOpenChange(false);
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
    if (isChecking) return;
    setConflictError(null);
    onOpenChange(false);
  }, [onOpenChange, isChecking]);

  const handleCancel = React.useCallback(() => {
    if (isChecking) return;
    setConflictError(null);
    onOpenChange(false);
  }, [onOpenChange, isChecking]);

  const handleApply = React.useCallback(async () => {
    const finalDate = dateTimePicker.getFinalDateTime();
    const durationMinutes = dateTimePicker.selectedDuration ?? defaultDuration;

    if (onBeforeApply && finalDate) {
      setIsChecking(true);
      setConflictError(null);
      try {
        const error = await onBeforeApply({ date: finalDate, durationMinutes });
        if (error) {
          setConflictError(error);
          setIsChecking(false);

          return;
        }
      } catch {
        setIsChecking(false);

        return;
      }
      setIsChecking(false);
    }

    requestAnimationFrame(() => {
      onChange?.(finalDate);
      if (showDuration && dateTimePicker.selectedDuration !== undefined) {
        onDurationChange?.(dateTimePicker.selectedDuration);
      }
      setConflictError(null);
      onOpenChange(false);
    });
  }, [
    dateTimePicker,
    onChange,
    onDurationChange,
    onOpenChange,
    showDuration,
    onBeforeApply,
    defaultDuration
  ]);

  const isDurationMissing =
    showDuration && dateTimePicker.selectedDuration === undefined;

  useDialogSubmit({
    open,
    onSubmit: handleApply,
    isDisabled: () => {
      if (isChecking) return true;
      const activeElement = document.activeElement;
      if (activeElement?.tagName === 'INPUT') return true;
      if (isDurationMissing) return true;

      return (
        (includesDate && dateTimePicker.dateInputError) ||
        (includesTime && dateTimePicker.timeInputError)
      );
    }
  });

  const handleTimeNext = React.useCallback(() => {
    if (showDuration) {
      durationInputRef.current?.focus();
    }
  }, [showDuration]);

  const handleDurationPrev = React.useCallback(() => {
    dateTimeInputRef.current?.focusTime();
  }, []);

  if (isMobile) {
    return (
      <PickerMobileContent
        open={open}
        onOpenChange={onOpenChange}
        direction={direction}
        includesDate={includesDate}
        includesTime={includesTime}
        showInput={showInput}
        showDuration={showDuration}
        dateTimePicker={dateTimePicker}
        dateTimeInputRef={dateTimeInputRef}
        durationInputRef={durationInputRef}
        handleTimeNext={handleTimeNext}
        handleDurationPrev={handleDurationPrev}
        handleCancel={handleCancel}
        handleApply={handleApply}
        isDurationMissing={isDurationMissing}
        isChecking={isChecking}
        conflictError={conflictError}
        forceTextStart={forceTextStart}
      />
    );
  }

  if (!isVisible) return null;

  return (
    <PickerDesktopContent
      open={open}
      shouldAnimate={shouldAnimate}
      position={position}
      direction={direction}
      className={className}
      includesDate={includesDate}
      includesTime={includesTime}
      showInput={showInput}
      showDuration={showDuration}
      dateTimePicker={dateTimePicker}
      dateTimeInputRef={dateTimeInputRef}
      durationInputRef={durationInputRef}
      pickerRef={pickerRef}
      handleTimeNext={handleTimeNext}
      handleDurationPrev={handleDurationPrev}
      handleBackdropClick={handleBackdropClick}
      handleCancel={handleCancel}
      handleApply={handleApply}
      handleAnimationEnd={handleAnimationEnd}
      isDurationMissing={isDurationMissing}
      isChecking={isChecking}
      conflictError={conflictError}
      forceTextStart={forceTextStart}
    />
  );
}
