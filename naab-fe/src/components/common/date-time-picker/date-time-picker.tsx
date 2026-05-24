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

function getPickerDimensions(
  mode: DateTimePickerMode,
  showDuration: boolean
): { height: number; width: number } {
  if (mode === 'date') return { height: 380, width: 296 };
  if (mode === 'time') return { height: 340, width: 296 };

  return { height: 480, width: showDuration ? 504 : 296 };
}

export function DateTimePicker(props: DateTimePickerProps) {
  const { i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const mode = props.mode ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';
  const showDuration = (props.showDuration ?? true) && includesTime;
  const showInput = !props.hideInput && (includesDate || includesTime);
  const defaultDuration = props.defaultDuration ?? 30;
  const direction = resolveFloatingPickerDirection(
    props.triggerRef?.current,
    i18n.dir() as 'ltr' | 'rtl'
  );

  const [isVisible, setIsVisible] = React.useState(false);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const [isChecking, setIsChecking] = React.useState(false);
  const [conflictError, setConflictError] =
    React.useState<LocalizedMessage | null>(null);
  const [position, setPosition] = React.useState<FloatingPickerPosition | null>(
    null
  );
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const durationInputRef = React.useRef<{ focus: () => void }>(null);
  const dateTimeInputRef = React.useRef<{
    focusTime: () => void;
    focusDate: () => void;
  }>(null);

  const dateTimePicker = useDateTimePicker({
    value: props.value,
    duration: props.duration,
    defaultDuration: showDuration ? defaultDuration : undefined,
    locale: i18n.language === 'ar' ? 'ar-SA' : 'en-US',
    mode,
    open: props.open
  });

  React.useEffect(() => {
    if (!props.open) return;
    setIsVisible(true);
    setShouldAnimate(false);
    setConflictError(null);
    setIsChecking(false);
    const animationFrameId = window.requestAnimationFrame(() => {
      setShouldAnimate(true);
    });

    return () => window.cancelAnimationFrame(animationFrameId);
  }, [props.open]);

  React.useLayoutEffect(() => {
    if (!props.open) return;
    const { height, width } = getPickerDimensions(mode, showDuration);
    const viewportPosition = getFloatingPickerPosition({
      triggerElement: props.triggerRef?.current,
      pickerHeight: height,
      pickerWidth: width
    });
    if (viewportPosition) setPosition(viewportPosition);
  }, [props.open, props.triggerRef, mode, showDuration]);

  const handleClose = React.useCallback(() => {
    if (isChecking) return;
    setConflictError(null);
    props.onOpenChange(false);
  }, [isChecking, props.onOpenChange]);

  const handleAnimationEnd = React.useCallback(
    (e: React.TransitionEvent) => {
      if (e.propertyName !== 'opacity' || props.open) return;
      setIsVisible(false);
      setPosition(null);
    },
    [props.open]
  );

  const handleApply = React.useCallback(async () => {
    const finalDate = dateTimePicker.getFinalDateTime();
    const durationMinutes =
      dateTimePicker.selectedDuration ?? defaultDuration;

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

          return;
        }
      } catch {
        return;
      } finally {
        setIsChecking(false);
      }
    }

    props.onChange?.(finalDate);
    if (showDuration && dateTimePicker.selectedDuration !== undefined) {
      props.onDurationChange?.(dateTimePicker.selectedDuration);
    }
    setConflictError(null);
    props.onOpenChange(false);
  }, [
    dateTimePicker,
    defaultDuration,
    props.onBeforeApply,
    props.onChange,
    props.onDurationChange,
    props.onOpenChange,
    showDuration
  ]);

  const isDurationMissing =
    showDuration && dateTimePicker.selectedDuration === undefined;

  useHotkey('Escape', handleClose, {
    enabled: props.open,
    preventDefault: true,
    stopPropagation: true,
    ignoreInputs: false,
    conflictBehavior: 'allow'
  });

  useDialogSubmit({
    open: props.open,
    onSubmit: handleApply,
    isDisabled: () => {
      if (isChecking) return true;
      if (document.activeElement?.tagName === 'INPUT') return true;
      if (isDurationMissing) return true;

      return (
        (includesDate && dateTimePicker.dateInputError) ||
        (includesTime && dateTimePicker.timeInputError)
      );
    }
  });

  const handleTimeNext = React.useCallback(() => {
    if (showDuration) durationInputRef.current?.focus();
  }, [showDuration]);

  const handleDurationPrev = React.useCallback(() => {
    dateTimeInputRef.current?.focusTime();
  }, []);

  const pickerContentProps = {
    open: props.open,
    onOpenChange: props.onOpenChange,
    direction,
    includesDate,
    includesTime,
    showInput,
    showDuration,
    dateTimePicker,
    dateTimeInputRef,
    durationInputRef,
    handleTimeNext,
    handleDurationPrev,
    handleApply,
    isDurationMissing,
    isChecking,
    conflictError,
    forceTextStart: props.forceTextStart
  };

  if (isMobile) {
    return (
      <PickerMobileContent
        {...pickerContentProps}
        handleCancel={handleClose}
      />
    );
  }

  if (!isVisible) return null;

  return (
    <PickerDesktopContent
      {...pickerContentProps}
      shouldAnimate={shouldAnimate}
      position={position}
      className={props.className}
      pickerRef={pickerRef}
      handleBackdropClick={handleClose}
      handleCancel={handleClose}
      handleAnimationEnd={handleAnimationEnd}
    />
  );
}
