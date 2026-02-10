import * as React from 'react';
import * as ReactDOM from 'react-dom';

import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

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

import { CalendarPicker } from './calendar-picker';
import { DurationInput } from './duration-input';
import { DurationTiles } from './duration-tiles';

type DateTimePickerMode = 'date' | 'time' | 'datetime';

export interface ConflictCheckParams {
  date: Date;
  durationMinutes: number;
}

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
  onBeforeApply?: (params: ConflictCheckParams) => Promise<string | null>;
}

const PICKER_HEIGHT_DATETIME = 480;
const PICKER_HEIGHT_DATE = 380;
const PICKER_HEIGHT_TIME = 340;
const PICKER_GAP = 8;
const CENTER_OFFSET = 40;
const EDGE_PADDING = 24;

type MobileTab = 'date' | 'time' | 'duration';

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
    onBeforeApply
  } = props;
  const { t, i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const mode = modeProp ?? 'datetime';
  const includesDate = mode === 'date' || mode === 'datetime';
  const includesTime = mode === 'time' || mode === 'datetime';
  const showDuration = (showDurationProp ?? true) && includesTime;
  const [mobileActiveTab, setMobileActiveTab] = React.useState<MobileTab>(
    includesDate ? 'date' : 'time'
  );
  const [isVisible, setIsVisible] = React.useState(false);
  const [shouldAnimate, setShouldAnimate] = React.useState(false);
  const [isChecking, setIsChecking] = React.useState(false);
  const [conflictError, setConflictError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (open) {
      setIsVisible(true);
      setShouldAnimate(false);
      setConflictError(null);
      setIsChecking(false);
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
      if (triggerRef?.current) {
        const triggerRect = triggerRef.current.getBoundingClientRect();
        const spaceAbove = triggerRect.top;
        const spaceBelow = window.innerHeight - triggerRect.bottom;
        const right = window.innerWidth - triggerRect.right;
        if (
          spaceAbove >= pickerHeight + PICKER_GAP ||
          spaceAbove > spaceBelow
        ) {
          const calculatedBottom =
            window.innerHeight - triggerRect.top + PICKER_GAP - CENTER_OFFSET;
          const maxBottom = window.innerHeight - pickerHeight - EDGE_PADDING;
          setPosition({
            bottom: Math.max(
              EDGE_PADDING,
              Math.min(calculatedBottom, maxBottom)
            ),
            right
          });
        } else {
          const calculatedTop = triggerRect.bottom + PICKER_GAP + CENTER_OFFSET;
          const maxTop = window.innerHeight - pickerHeight - EDGE_PADDING;
          setPosition({
            top: Math.max(EDGE_PADDING, Math.min(calculatedTop, maxTop)),
            right
          });
        }
      } else {
        const centeredTop = window.innerHeight / 2 - 200;
        const maxTop = window.innerHeight - pickerHeight - EDGE_PADDING;
        setPosition({
          top: Math.max(EDGE_PADDING, Math.min(centeredTop, maxTop)),
          right: window.innerWidth / 2 - 250
        });
      }
    }
  }, [open, triggerRef, mode]);

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (isChecking) return;
        setConflictError(null);
        onOpenChange(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open, onOpenChange, isChecking]);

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
      if (activeElement?.tagName === 'INPUT') {
        return true;
      }
      if (isDurationMissing) {
        return true;
      }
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

  const mobileTabs = React.useMemo(() => {
    const tabs: { id: MobileTab; label: string }[] = [];
    if (includesDate) {
      tabs.push({ id: 'date', label: t('common.dateTimePicker.tabs.date') });
    }
    if (includesTime) {
      tabs.push({ id: 'time', label: t('common.dateTimePicker.tabs.time') });
    }
    if (showDuration) {
      tabs.push({
        id: 'duration',
        label: t('common.dateTimePicker.tabs.duration')
      });
    }
    return tabs;
  }, [includesDate, includesTime, showDuration, t]);

  if (isMobile) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent
          side="bottom"
          className="p-0 rounded-t-2xl max-h-[85dvh]"
          showCloseButton={false}
        >
          <SheetHeader className="px-4 py-3 border-b border-border-default">
            <SheetTitle className="text-base">
              {t('common.dateTimePicker.title')}
            </SheetTitle>
          </SheetHeader>
          {mobileTabs.length > 1 && (
            <div className="flex border-b border-border-default">
              {mobileTabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMobileActiveTab(tab.id)}
                  className={cn(
                    'flex-1 py-3 text-sm font-medium relative',
                    mobileActiveTab === tab.id
                      ? 'text-primary'
                      : 'text-text-secondary hover:text-text-primary'
                  )}
                >
                  {tab.label}
                  {mobileActiveTab === tab.id && (
                    <div className="absolute bottom-0 inset-x-0 h-0.5 bg-primary" />
                  )}
                </button>
              ))}
            </div>
          )}
          <div className="overflow-y-auto max-h-[60dvh]">
            {mobileActiveTab === 'date' && includesDate && (
              <div className="p-4">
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
              </div>
            )}
            {mobileActiveTab === 'time' && includesTime && (
              <div className="p-4">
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
              </div>
            )}
            {mobileActiveTab === 'duration' && showDuration && (
              <div className="p-4">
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
              </div>
            )}
          </div>
          {conflictError && (
            <div className="flex items-center gap-2 px-4 py-3 border-t border-error/20 bg-error/5">
              <WarningCircleIcon
                size={18}
                weight="fill"
                className="text-error shrink-0"
              />
              <span className="text-sm text-error">{conflictError}</span>
            </div>
          )}
          <div className="flex items-center gap-2 px-4 py-3 border-t border-border-default">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={handleCancel}
              disabled={isChecking}
            >
              {t('common.dateTimePicker.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              className="flex-1"
              onClick={handleApply}
              disabled={isDurationMissing}
              loading={isChecking}
            >
              {t('common.dateTimePicker.apply')}
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  if (!isVisible || !position) {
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
        data-state={open && shouldAnimate ? 'open' : 'closed'}
        className="fixed inset-0 bg-black/20 backdrop-blur-[1px] z-9998 transition-opacity duration-150 data-[state=open]:opacity-100 data-[state=closed]:opacity-0"
        onClick={handleBackdropClick}
        onMouseDown={(e) => e.preventDefault()}
      />
      <div
        ref={pickerRef}
        data-state={open && shouldAnimate ? 'open' : 'closed'}
        style={positionStyle}
        className={cn(
          'fixed z-9999 bg-background-base rounded-xl shadow-xl border-2 border-border-dark overflow-hidden w-fit pointer-events-auto',
          'transition-all duration-150 data-[state=open]:opacity-100 data-[state=open]:translate-y-0 data-[state=closed]:opacity-0 data-[state=closed]:translate-y-2',
          className
        )}
        onMouseDown={(e) => e.stopPropagation()}
        onTransitionEnd={handleAnimationEnd}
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
                  <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default hover:border-border-dark focus-within:border-border-dark">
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
        {conflictError && (
          <div className="flex items-center gap-2 px-4 py-2.5 border-t border-error/20 bg-error/5">
            <WarningCircleIcon
              size={16}
              weight="fill"
              className="text-error shrink-0"
            />
            <span className="text-sm text-error">{conflictError}</span>
          </div>
        )}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-border-default">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="px-4"
            onClick={handleCancel}
            disabled={isChecking}
          >
            {t('common.dateTimePicker.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            className="px-4"
            size="sm"
            onClick={handleApply}
            disabled={isDurationMissing}
            loading={isChecking}
          >
            {t('common.dateTimePicker.apply')}
          </Button>
        </div>
      </div>
    </>
  );

  return ReactDOM.createPortal(content, document.body);
}
