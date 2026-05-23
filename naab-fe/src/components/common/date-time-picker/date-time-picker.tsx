import * as React from 'react';
import type { DateTimePickerProps } from '@/@types/common/components/date-time-picker/date-time-picker';
import type {
  DateTimeInputHandle,
  DurationInputHandle
} from '@/@types/common/components/date-time-picker/picker-shared';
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

const PICKER_HEIGHT_DATETIME = 480;
const PICKER_HEIGHT_DATE = 380;
const PICKER_HEIGHT_TIME = 340;
const PICKER_WIDTH_DATETIME = 504;
const PICKER_WIDTH_DATE = 296;
const PICKER_WIDTH_TIME = 296;

function getPickerHeight(mode: NonNullable<DateTimePickerProps['mode']>) {
  if (mode === 'date') return PICKER_HEIGHT_DATE;
  if (mode === 'time') return PICKER_HEIGHT_TIME;

  return PICKER_HEIGHT_DATETIME;
}

function getPickerWidth(
  mode: NonNullable<DateTimePickerProps['mode']>,
  showDuration: boolean
) {
  if (mode === 'date') return PICKER_WIDTH_DATE;
  if (mode === 'time') return PICKER_WIDTH_TIME;

  return showDuration ? PICKER_WIDTH_DATETIME : PICKER_WIDTH_DATE;
}

export function DateTimePicker(props: DateTimePickerProps) {
  const { i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const direction = resolveFloatingPickerDirection(
    props.triggerRef?.current,
    i18n.dir() as 'ltr' | 'rtl'
  );
  const mode = props.mode ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';
  const showDuration = (props.showDuration ?? true) && includesTime;
  const showInput = !props.hideInput && (includesDate || includesTime);
  const defaultDuration = props.defaultDuration ?? 30;
  const [isVisible, setIsVisible] = React.useState(false);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const [isChecking, setIsChecking] = React.useState(false);
  const [conflictError, setConflictError] =
    React.useState<LocalizedMessage | null>(null);

  React.useEffect(() => {
    if (props.open) {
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
  }, [props.open]);

  const handleAnimationEnd = React.useCallback(
    (e: React.TransitionEvent) => {
      if (e.propertyName !== 'opacity') return;
      if (!props.open) {
        setIsVisible(false);
        setPosition(null);
      }
    },
    [props.open]
  );

  const pickerRef = React.useRef<HTMLDivElement>(null);
  const durationInputRef = React.useRef<DurationInputHandle>(null);
  const dateTimeInputRef = React.useRef<DateTimeInputHandle>(null);
  const [position, setPosition] = React.useState<FloatingPickerPosition | null>(
    null
  );

  const dateTimePicker = useDateTimePicker({
    value: props.value,
    onChange: props.onChange,
    duration: props.duration,
    defaultDuration: showDuration ? defaultDuration : undefined,
    locale: i18n.language === 'ar' ? 'ar-SA' : 'en-US',
    mode,
    open: props.open
  });

  React.useLayoutEffect(() => {
    if (props.open) {
      const viewportPosition = getFloatingPickerPosition({
        triggerElement: props.triggerRef?.current,
        pickerHeight: getPickerHeight(mode),
        pickerWidth: getPickerWidth(mode, showDuration)
      });
      if (viewportPosition) {
        setPosition(viewportPosition);
      }
    }
  }, [props.open, props.triggerRef, mode, showDuration]);

  useHotkey(
    'Escape',
    () => {
      if (isChecking) return;
      setConflictError(null);
      props.onOpenChange(false);
    },
    {
      enabled: props.open,
      preventDefault: true,
      stopPropagation: true,
      ignoreInputs: false,
      conflictBehavior: 'allow'
    }
  );

  const handleBackdropClick = React.useCallback(() => {
    if (isChecking) return;
    setConflictError(null);
    props.onOpenChange(false);
  }, [props.onOpenChange, isChecking]);

  const handleCancel = React.useCallback(() => {
    if (isChecking) return;
    setConflictError(null);
    props.onOpenChange(false);
  }, [props.onOpenChange, isChecking]);

  const handleApply = React.useCallback(async () => {
    const finalDate = dateTimePicker.getFinalDateTime();
    const durationMinutes = dateTimePicker.selectedDuration ?? defaultDuration;

    if (props.onBeforeApply && finalDate) {
      setIsChecking(true);
      setConflictError(null);
      try {
        const error = await props.onBeforeApply({
          date: finalDate,
          durationMinutes
        });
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
      props.onChange?.(finalDate);
      if (showDuration && dateTimePicker.selectedDuration !== undefined) {
        props.onDurationChange?.(dateTimePicker.selectedDuration);
      }
      setConflictError(null);
      props.onOpenChange(false);
    });
  }, [
    dateTimePicker,
    props.onChange,
    props.onDurationChange,
    props.onOpenChange,
    props.onBeforeApply,
    showDuration,
    defaultDuration
  ]);

  const isDurationMissing =
    showDuration && dateTimePicker.selectedDuration === undefined;

  useDialogSubmit({
    open: props.open,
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
        open={props.open}
        onOpenChange={props.onOpenChange}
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
        forceTextStart={props.forceTextStart}
      />
    );
  }

  if (!isVisible) return null;

  return (
    <PickerDesktopContent
      open={props.open}
      shouldAnimate={shouldAnimate}
      position={position}
      direction={direction}
      className={props.className}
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
      forceTextStart={props.forceTextStart}
    />
  );
}
