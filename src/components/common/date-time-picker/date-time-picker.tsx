import * as React from 'react';

import * as ReactDOM from 'react-dom';

import { AnimatePresence, motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

import { CalendarPicker } from './calendar-picker';
import { DurationInput } from './duration-input';
import { DurationTiles } from './duration-tiles';
import { DateTimeInput } from '@/components/common/date-time-input';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle
} from '@/components/ui/sheet';
import { useBreakpoint } from '@/hooks/common';
import { useDateTimePicker } from '@/hooks/common/date-time-picker';
import { useDialogSubmit } from '@/hooks/common/use-dialog-submit';
import { cn } from '@/utils/common';

type DateTimePickerMode = 'date' | 'time' | 'datetime';

interface DateTimePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  duration?: number;
  onDurationChange?: (minutes: number) => void;
  triggerRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  mode?: DateTimePickerMode;
  showDuration?: boolean;
}

const PICKER_HEIGHT_DATETIME = 480;
const PICKER_HEIGHT_DATE = 380;
const PICKER_HEIGHT_TIME = 340;
const PICKER_GAP = 8;
const CENTER_OFFSET = 40;
const EDGE_PADDING = 24;

type MobileTab = 'date' | 'time' | 'duration';

export function DateTimePicker(props: DateTimePickerProps) {
  const { t, i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const mode = props.mode ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';
  const showDuration = (props.showDuration ?? true) && includesTime;
  const [mobileActiveTab, setMobileActiveTab] = React.useState<MobileTab>(
    includesDate ? 'date' : 'time'
  );

  const pickerRef = React.useRef<HTMLDivElement>(null);
  const durationInputRef = React.useRef<{ focus: () => void }>(null);
  const dateTimeInputRef = React.useRef<{
    focusTime: () => void;
    focusDate: () => void;
  }>(null);
  const [position, setPosition] = React.useState<{
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);
  const [opensUpward, setOpensUpward] = React.useState(false);
  const [isVisible, setIsVisible] = React.useState(false);
  const [isAnimating, setIsAnimating] = React.useState(false);

  const dateTimePicker = useDateTimePicker({
    value: props.value,
    onChange: props.onChange,
    duration: props.duration,
    locale: i18n.language === 'ar' ? 'ar-SA' : 'en-US',
    mode
  });

  // Determine picker height based on mode
  const getPickerHeight = () => {
    if (mode === 'date') return PICKER_HEIGHT_DATE;
    if (mode === 'time') return PICKER_HEIGHT_TIME;
    return PICKER_HEIGHT_DATETIME;
  };

  // Calculate position synchronously when open changes
  React.useLayoutEffect(() => {
    if (props.open) {
      setIsAnimating(true);
      setIsVisible(false);

      const pickerHeight = getPickerHeight();

      if (props.triggerRef?.current) {
        const triggerRect = props.triggerRef.current.getBoundingClientRect();
        const spaceAbove = triggerRect.top;
        const spaceBelow = window.innerHeight - triggerRect.bottom;
        const right = window.innerWidth - triggerRect.right;
        if (
          spaceAbove >= pickerHeight + PICKER_GAP ||
          spaceAbove > spaceBelow
        ) {
          setOpensUpward(true);
          const calculatedBottom =
            window.innerHeight - triggerRect.top + PICKER_GAP - CENTER_OFFSET;
          const maxBottom = window.innerHeight - pickerHeight - EDGE_PADDING;
          setPosition({
            bottom: Math.max(EDGE_PADDING, Math.min(calculatedBottom, maxBottom)),
            right
          });
        } else {
          setOpensUpward(false);
          const calculatedTop = triggerRect.bottom + PICKER_GAP + CENTER_OFFSET;
          const maxTop = window.innerHeight - pickerHeight - EDGE_PADDING;
          setPosition({
            top: Math.max(EDGE_PADDING, Math.min(calculatedTop, maxTop)),
            right
          });
        }
      } else {
        setOpensUpward(false);
        const centeredTop = window.innerHeight / 2 - 200;
        const maxTop = window.innerHeight - pickerHeight - EDGE_PADDING;
        setPosition({
          top: Math.max(EDGE_PADDING, Math.min(centeredTop, maxTop)),
          right: window.innerWidth / 2 - 250
        });
      }
    }
  }, [props.open, props.triggerRef, mode]);

  // Trigger animation after element is in the DOM and adjust position if needed
  React.useEffect(() => {
    if (props.open && position && !isVisible) {
      const frame1 = requestAnimationFrame(() => {
        const frame2 = requestAnimationFrame(() => {
          if (pickerRef.current) {
            const rect = pickerRef.current.getBoundingClientRect();
            const viewportHeight = window.innerHeight;
            if (rect.bottom > viewportHeight - EDGE_PADDING) {
              const overflow = rect.bottom - (viewportHeight - EDGE_PADDING);
              if (position.top !== undefined) {
                setPosition((prev) =>
                  prev
                    ? { ...prev, top: Math.max(EDGE_PADDING, prev.top! - overflow) }
                    : prev
                );
              }
            }
            if (rect.top < EDGE_PADDING) {
              const overflow = EDGE_PADDING - rect.top;
              if (position.bottom !== undefined) {
                setPosition((prev) =>
                  prev
                    ? { ...prev, bottom: Math.max(EDGE_PADDING, prev.bottom! - overflow) }
                    : prev
                );
              }
            }
          }
          setIsVisible(true);
        });
        return () => cancelAnimationFrame(frame2);
      });
      return () => cancelAnimationFrame(frame1);
    }
  }, [props.open, position, isVisible]);

  // Handle close animation
  React.useEffect(() => {
    if (!props.open && isAnimating) {
      setIsVisible(false);
      const timeout = setTimeout(() => {
        setIsAnimating(false);
        setPosition(null);
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [props.open, isAnimating]);

  React.useEffect(() => {
    if (!props.open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        props.onOpenChange(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [props]);

  const handleBackdropClick = React.useCallback(() => {
    props.onOpenChange(false);
  }, [props]);

  const handleCancel = React.useCallback(() => {
    props.onOpenChange(false);
  }, [props]);

  const handleApply = React.useCallback(() => {
    requestAnimationFrame(() => {
      const finalDate = dateTimePicker.getFinalDateTime();
      props.onChange?.(finalDate);
      if (showDuration && dateTimePicker.selectedDuration !== undefined) {
        props.onDurationChange?.(dateTimePicker.selectedDuration);
      }
      props.onOpenChange(false);
    });
  }, [dateTimePicker, props, showDuration]);

  useDialogSubmit({
    open: props.open,
    onSubmit: handleApply,
    isDisabled: () =>
      (includesDate && dateTimePicker.dateInputError) ||
      (includesTime && dateTimePicker.timeInputError)
  });

  const handleTimeNext = React.useCallback(() => {
    if (showDuration) {
      durationInputRef.current?.focus();
    }
  }, [showDuration]);

  const handleDurationPrev = React.useCallback(() => {
    dateTimeInputRef.current?.focusTime();
  }, []);

  // Build available tabs for mobile
  const mobileTabs = React.useMemo(() => {
    const tabs: { id: MobileTab; label: string }[] = [];
    if (includesDate) {
      tabs.push({ id: 'date', label: t('common.dateTimePicker.tabs.date') });
    }
    if (includesTime) {
      tabs.push({ id: 'time', label: t('common.dateTimePicker.tabs.time') });
    }
    if (showDuration) {
      tabs.push({ id: 'duration', label: t('common.dateTimePicker.tabs.duration') });
    }
    return tabs;
  }, [includesDate, includesTime, showDuration, t]);

  // Mobile rendering with Sheet
  if (isMobile) {
    return (
      <Sheet open={props.open} onOpenChange={props.onOpenChange}>
        <SheetContent side="bottom" className="p-0 rounded-t-2xl max-h-[85dvh]" showCloseButton={false}>
          <SheetHeader className="px-4 py-3 border-b border-border-default">
            <SheetTitle className="text-base">
              {t('common.dateTimePicker.title')}
            </SheetTitle>
          </SheetHeader>
          {/* Tabs */}
          {mobileTabs.length > 1 && (
            <div className="flex border-b border-border-default">
              {mobileTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileActiveTab(tab.id)}
                  className={cn(
                    'flex-1 py-3 text-sm font-medium transition-colors relative',
                    mobileActiveTab === tab.id
                      ? 'text-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  )}
                >
                  {tab.label}
                  {mobileActiveTab === tab.id && (
                    <motion.div
                      layoutId="mobile-tab-indicator"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                </button>
              ))}
            </div>
          )}
          {/* Tab Content */}
          <div className="overflow-y-auto max-h-[60dvh]">
            <AnimatePresence mode="wait">
              {mobileActiveTab === 'date' && includesDate && (
                <motion.div
                  key="date"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className="p-4"
                >
                  <DateTimeInput
                    ref={dateTimeInputRef}
                    date={dateTimePicker.selectedDate}
                    hours={dateTimePicker.hours}
                    minutes={dateTimePicker.minutes}
                    onDateInput={dateTimePicker.handleFlexibleDateInput}
                    onTimeInput={dateTimePicker.handleFlexibleTimeInput}
                    onTimeNext={handleTimeNext}
                    dateError={dateTimePicker.dateInputError}
                    timeError={dateTimePicker.timeInputError}
                    autoFocus={false}
                    showDate={true}
                    showTime={false}
                    className="w-full mb-4"
                  />
                  <CalendarPicker dateTimePicker={dateTimePicker} />
                </motion.div>
              )}
              {mobileActiveTab === 'time' && includesTime && (
                <motion.div
                  key="time"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className="p-4"
                >
                  <DateTimeInput
                    ref={dateTimeInputRef}
                    date={dateTimePicker.selectedDate}
                    hours={dateTimePicker.hours}
                    minutes={dateTimePicker.minutes}
                    onDateInput={dateTimePicker.handleFlexibleDateInput}
                    onTimeInput={dateTimePicker.handleFlexibleTimeInput}
                    onTimeNext={handleTimeNext}
                    dateError={dateTimePicker.dateInputError}
                    timeError={dateTimePicker.timeInputError}
                    autoFocus={false}
                    showDate={false}
                    showTime={true}
                    className="w-full"
                  />
                </motion.div>
              )}
              {mobileActiveTab === 'duration' && showDuration && (
                <motion.div
                  key="duration"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ duration: 0.2 }}
                  className="p-4"
                >
                  <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default mb-4">
                    <DurationInput
                      ref={durationInputRef}
                      hours={dateTimePicker.durationHours}
                      minutes={dateTimePicker.durationMinutes}
                      onInput={dateTimePicker.handleDurationInput}
                      onPrev={handleDurationPrev}
                    />
                  </div>
                  <DurationTiles
                    selectedDuration={dateTimePicker.selectedDuration}
                    onSelect={dateTimePicker.handleDurationSelect}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          {/* Footer */}
          <div className="flex items-center gap-2 px-4 py-3 border-t border-border-default">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleCancel}
            >
              {t('common.dateTimePicker.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              className="flex-1"
              onClick={handleApply}
            >
              {t('common.dateTimePicker.apply')}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  // Desktop rendering
  if (!props.open && !isAnimating) {
    return null;
  }

  if (!position) {
    return null;
  }

  const positionStyle: React.CSSProperties = {
    right: position.right
  };
  if (position.top !== undefined) {
    positionStyle.top = position.top;
  }
  if (position.bottom !== undefined) {
    positionStyle.bottom = position.bottom;
  }

  const content = (
    <>
      <div
        className={cn(
          'fixed inset-0 bg-black/20 backdrop-blur-[1px] z-9998 transition-opacity duration-100',
          isVisible ? 'opacity-100' : 'opacity-0'
        )}
        onClick={handleBackdropClick}
        onMouseDown={(e) => e.preventDefault()}
      />
      <div
        ref={pickerRef}
        style={positionStyle}
        className={cn(
          'fixed z-9999 bg-background-base rounded-xl shadow-xl border-2 border-border-dark overflow-hidden w-fit transition-all duration-100 pointer-events-auto',
          isVisible
            ? 'opacity-100 translate-y-0'
            : opensUpward
              ? 'opacity-0 translate-y-2'
              : 'opacity-0 -translate-y-2',
          props.className
        )}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex gap-x-2">
          <div className="flex flex-col">
            {(includesDate || includesTime) && (
              <div className="px-4 pt-4">
                <DateTimeInput
                  ref={dateTimeInputRef}
                  date={dateTimePicker.selectedDate}
                  hours={dateTimePicker.hours}
                  minutes={dateTimePicker.minutes}
                  onDateInput={dateTimePicker.handleFlexibleDateInput}
                  onTimeInput={dateTimePicker.handleFlexibleTimeInput}
                  onTimeNext={handleTimeNext}
                  dateError={dateTimePicker.dateInputError}
                  timeError={dateTimePicker.timeInputError}
                  autoFocus={true}
                  showDate={includesDate}
                  showTime={includesTime}
                  className="w-full"
                />
              </div>
            )}
            {includesDate && <CalendarPicker dateTimePicker={dateTimePicker} />}
          </div>
          {showDuration && (
            <>
              <div className="w-px bg-border my-4" />
              <div className="flex flex-col p-4 max-h-94 overflow-y-auto">
                <div className="flex flex-col gap-1 mb-4">
                  <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default hover:border-border-dark focus-within:border-border-dark transition-colors duration-150">
                    <DurationInput
                      ref={durationInputRef}
                      hours={dateTimePicker.durationHours}
                      minutes={dateTimePicker.durationMinutes}
                      onInput={dateTimePicker.handleDurationInput}
                      onPrev={handleDurationPrev}
                    />
                  </div>
                </div>
                <DurationTiles
                  selectedDuration={dateTimePicker.selectedDuration}
                  onSelect={dateTimePicker.handleDurationSelect}
                />
              </div>
            </>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-border-default">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="px-4"
            onClick={handleCancel}
          >
            {t('common.dateTimePicker.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            className="px-4"
            size="sm"
            onClick={handleApply}
          >
            {t('common.dateTimePicker.apply')}
          </Button>
        </div>
      </div>
    </>
  );

  return ReactDOM.createPortal(content, document.body);
}
