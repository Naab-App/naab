import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DateTimeInput } from '@/components/common/date-time-input/date-time-input';
import { CalendarPicker } from '@/components/common/date-time-picker/calendar-picker';
import { DurationInput } from '@/components/common/date-time-picker/duration-input';
import { DurationTiles } from '@/components/common/date-time-picker/duration-tiles';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle
} from '@/components/ui/drawer';
import { useDateTimePicker } from '@/hooks/common/date-time-picker';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useDialogSubmit } from '@/hooks/common/use-dialog-submit';
import { cn } from '@/utils/common/cn';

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
  forceTextStart?: boolean;
}

const PICKER_HEIGHT_DATETIME = 480;
const PICKER_HEIGHT_DATE = 380;
const PICKER_HEIGHT_TIME = 340;
const PICKER_WIDTH_DATETIME = 504;
const PICKER_WIDTH_DATE = 296;
const PICKER_WIDTH_TIME = 296;
const PICKER_GAP = 8;
const EDGE_PADDING = 24;

type MobileTab = 'date' | 'time' | 'duration';

function resolvePickerDirection(
  triggerElement: HTMLElement | null | undefined,
  fallbackDirection: 'ltr' | 'rtl'
): 'ltr' | 'rtl' {
  if (typeof window === 'undefined') {
    return fallbackDirection;
  }

  const element = triggerElement ?? null;
  if (element) {
    const nearestDir = element.closest('[dir]')?.getAttribute('dir');
    if (nearestDir === 'ltr' || nearestDir === 'rtl') {
      return nearestDir;
    }

    const computedDirection = window.getComputedStyle(element).direction;
    if (computedDirection === 'ltr' || computedDirection === 'rtl') {
      return computedDirection;
    }
  }

  const documentDir = document.documentElement.getAttribute('dir');

  if (documentDir === 'ltr' || documentDir === 'rtl') {
    return documentDir;
  }

  return fallbackDirection;
}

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
    onBeforeApply,
    forceTextStart
  } = props;
  const { t, i18n } = useTranslation();
  const { isMobile } = useBreakpoint();
  const direction = resolvePickerDirection(
    triggerRef?.current,
    i18n.dir() as 'ltr' | 'rtl'
  );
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
    left: number;
    transformX: 'center' | 'left' | 'right';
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
      const pickerWidth =
        mode === 'date'
          ? PICKER_WIDTH_DATE
          : mode === 'time'
            ? PICKER_WIDTH_TIME
            : showDuration
              ? PICKER_WIDTH_DATETIME
              : PICKER_WIDTH_DATE;

      if (triggerRef?.current) {
        const triggerRect = triggerRef.current.getBoundingClientRect();
        const spaceAbove = triggerRect.top;
        const spaceBelow = window.innerHeight - triggerRect.bottom;
        const triggerCenter = triggerRect.left + triggerRect.width / 2;

        const halfPickerWidth = pickerWidth / 2;
        const spaceLeft = triggerCenter;
        const spaceRight = window.innerWidth - triggerCenter;

        let left: number;
        let transformX: 'center' | 'left' | 'right' = 'center';

        if (spaceLeft < halfPickerWidth + EDGE_PADDING) {
          left = EDGE_PADDING;
          transformX = 'left';
        } else if (spaceRight < halfPickerWidth + EDGE_PADDING) {
          left = window.innerWidth - EDGE_PADDING;
          transformX = 'right';
        } else {
          left = triggerCenter;
          transformX = 'center';
        }

        if (
          spaceAbove >= pickerHeight + PICKER_GAP ||
          spaceAbove > spaceBelow
        ) {
          const calculatedBottom =
            window.innerHeight - triggerRect.top + PICKER_GAP;
          const maxBottom = window.innerHeight - pickerHeight - EDGE_PADDING;
          setPosition({
            bottom: Math.max(
              EDGE_PADDING,
              Math.min(calculatedBottom, maxBottom)
            ),
            left,
            transformX
          });
        } else {
          const calculatedTop = triggerRect.bottom + PICKER_GAP;
          const maxTop = window.innerHeight - pickerHeight - EDGE_PADDING;
          setPosition({
            top: Math.max(EDGE_PADDING, Math.min(calculatedTop, maxTop)),
            left,
            transformX
          });
        }
      } else {
        setPosition({
          top: Math.max(
            EDGE_PADDING,
            Math.min(
              window.innerHeight / 2 - 200,
              window.innerHeight - pickerHeight - EDGE_PADDING
            )
          ),
          left: window.innerWidth / 2,
          transformX: 'center'
        });
      }
    }
  }, [open, triggerRef, mode, showDuration]);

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
      <Drawer open={open} onOpenChange={onOpenChange}>
        <DrawerContent
          side="bottom"
          showCloseButton={false}
          dir={direction}
          className="p-0 rounded-t-2xl max-h-[85dvh]"
        >
          <DrawerHeader className="px-4 py-3 border-b border-border-default">
            <DrawerTitle className="text-base">
              {t('common.dateTimePicker.title')}
            </DrawerTitle>
          </DrawerHeader>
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
                  direction={direction}
                  forceTextStart={forceTextStart}
                  className="w-full mb-4"
                />
                <CalendarPicker
                  dateTimePicker={dateTimePicker}
                  direction={direction}
                />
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
                  direction={direction}
                  forceTextStart={forceTextStart}
                  className="w-full"
                />
              </div>
            )}
            {mobileActiveTab === 'duration' && showDuration && (
              <div className="p-4">
                <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default mb-4">
                  <DurationInput
                    ref={durationInputRef}
                    dateTimePicker={dateTimePicker}
                    onPrev={handleDurationPrev}
                    direction={direction}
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
              layout="grow"
              onClick={handleCancel}
              disabled={isChecking}
            >
              {t('common.dateTimePicker.cancel')}
            </Button>
            <Button
              type="button"
              variant="primary"
              layout="grow"
              onClick={handleApply}
              disabled={isDurationMissing}
              loading={isChecking}
            >
              {t('common.dateTimePicker.apply')}
            </Button>
          </div>
        </DrawerContent>
      </Drawer>
    );
  }

  if (!isVisible || !position) {
    return null;
  }

  const positionStyle: React.CSSProperties = {
    left: position.left
  };

  if (position.transformX === 'center') {
    positionStyle.transform = 'translateX(-50%)';
  } else if (position.transformX === 'right') {
    positionStyle.transform = 'translateX(-100%)';
  }

  if (position.top !== undefined) {
    positionStyle.top = position.top;
  }
  if (position.bottom !== undefined) {
    positionStyle.bottom = position.bottom;
  }

  return ReactDOM.createPortal(
    <>
      <div
        data-state={open && shouldAnimate ? 'open' : 'closed'}
        className="fixed inset-0 bg-black/20 backdrop-blur-[1px] transition-opacity duration-150 pointer-events-auto data-[state=open]:opacity-100 data-[state=closed]:opacity-0"
        style={{ zIndex: 9998 }}
        onClick={handleBackdropClick}
      />
      <div
        ref={pickerRef}
        data-state={open && shouldAnimate ? 'open' : 'closed'}
        dir={direction}
        style={{ ...positionStyle, zIndex: 9999 }}
        className={cn(
          'fixed bg-background-base rounded-xl shadow-xl border-2 border-border-dark overflow-hidden w-fit pointer-events-auto',
          'transition-all duration-150 data-[state=open]:opacity-100 data-[state=open]:translate-y-0 data-[state=closed]:opacity-0 data-[state=closed]:translate-y-2',
          className
        )}
        onClick={(e) => e.stopPropagation()}
        onTransitionEnd={handleAnimationEnd}
      >
        <div className="flex">
          <div className="flex flex-col w-[296px] shrink-0">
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
                  direction={direction}
                  forceTextStart={forceTextStart}
                  className="w-full"
                />
              </div>
            )}
            {includesDate && (
              <CalendarPicker
                dateTimePicker={dateTimePicker}
                direction={direction}
              />
            )}
          </div>
          {showDuration && (
            <>
              <div className="w-px bg-border my-4" />
              <div className="flex flex-col p-4 w-[200px] shrink-0 max-h-94 overflow-y-auto">
                <div className="flex flex-col gap-1 mb-4">
                  <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default hover:border-border-dark focus-within:border-border-dark">
                    <DurationInput
                      ref={durationInputRef}
                      dateTimePicker={dateTimePicker}
                      onPrev={handleDurationPrev}
                      direction={direction}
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
            size="smWide"
            onClick={handleCancel}
            disabled={isChecking}
          >
            {t('common.dateTimePicker.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="smWide"
            onClick={handleApply}
            disabled={isDurationMissing}
            loading={isChecking}
          >
            {t('common.dateTimePicker.apply')}
          </Button>
        </div>
      </div>
    </>,
    document.body
  );
}
