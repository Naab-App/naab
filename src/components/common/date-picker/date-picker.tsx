import * as React from 'react';
import * as ReactDOM from 'react-dom';
import {
  CalendarIcon,
  CaretLeftIcon,
  CaretRightIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { useDatePicker } from '@/hooks/common/date-picker';
import { useDialogSubmit } from '@/hooks/common/use-dialog-submit';
import { cn } from '@/utils/common/cn';

interface DatePickerProps {
  value?: Date | null;
  onChange?: (date: Date | null) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  error?: boolean;
}

const PICKER_HEIGHT = 340;
const PICKER_GAP = 8;
const WEEK_DAY_KEYS = ['su', 'mo', 'tu', 'we', 'th', 'fr', 'sa'] as const;
const OVERLAY_ROOT_ID = 'date-picker-overlay-root';

export function DatePicker(props: DatePickerProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const pickerRef = React.useRef<HTMLDivElement>(null);
  const overlayRootRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    let root = document.getElementById(OVERLAY_ROOT_ID) as HTMLDivElement | null;
    if (!root) {
      root = document.createElement('div');
      root.id = OVERLAY_ROOT_ID;
      document.body.appendChild(root);
    }
    overlayRootRef.current = root;

    return () => {
      overlayRootRef.current = null;
    };
  }, []);
  const [position, setPosition] = React.useState<{
    top?: number;
    bottom?: number;
    left: number;
  } | null>(null);
  const [opensUpward, setOpensUpward] = React.useState(false);
  const [isVisible, setIsVisible] = React.useState(false);

  const datePicker = useDatePicker({
    value: props.value,
    onChange: props.onChange,
    locale: i18n.language === 'ar' ? 'ar-SA' : 'en-US'
  });

  React.useLayoutEffect(() => {
    if (open && triggerRef.current) {
      const triggerRect = triggerRef.current.getBoundingClientRect();
      const spaceAbove = triggerRect.top;
      const spaceBelow = window.innerHeight - triggerRect.bottom;
      const minSpace = PICKER_HEIGHT + PICKER_GAP;
      const canOpenDown = spaceBelow >= minSpace;
      const canOpenUp = spaceAbove >= minSpace;

      if (canOpenDown && (!canOpenUp || spaceBelow >= spaceAbove)) {
        setOpensUpward(false);
        setPosition({
          top: triggerRect.bottom + PICKER_GAP,
          left: triggerRect.left
        });
      } else {
        setOpensUpward(true);
        setPosition({
          bottom: window.innerHeight - triggerRect.top + PICKER_GAP,
          left: triggerRect.left
        });
      }
    } else if (!open) {
      setPosition(null);
      setIsVisible(false);
    }
  }, [open]);

  React.useEffect(() => {
    if (open && position && !isVisible) {
      const frame = requestAnimationFrame(() => {
        setIsVisible(true);
      });

      return () => cancelAnimationFrame(frame);
    }
  }, [open, position, isVisible]);

  React.useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown, true);

    return () => {
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [open]);

  const handleBackdropClick = React.useCallback(
    (e: React.MouseEvent | React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
    },
    []
  );

  const handleApply = React.useCallback(() => {
    setOpen(false);
  }, []);

  const handleTriggerClick = React.useCallback(() => {
    if (!props.disabled) {
      setOpen(true);
    }
  }, [props.disabled]);

  useDialogSubmit({
    open,
    onSubmit: handleApply,
    isDisabled: () => datePicker.dateInputError
  });

  const formatDisplayDate = (date: Date | null) => {
    if (!date) return '';

    return date.toLocaleDateString(i18n.language === 'ar' ? 'ar-SA' : 'en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const handleClear = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      datePicker.clearDate();
    },
    [datePicker]
  );

  const positionStyle: React.CSSProperties | undefined = position
    ? {
        left: position.left,
        ...(position.top !== undefined && { top: position.top }),
        ...(position.bottom !== undefined && { bottom: position.bottom })
      }
    : undefined;

  return (
    <>
      <Button
        ref={triggerRef}
        type="button"
        variant="outline"
        disabled={props.disabled}
        onClick={handleTriggerClick}
        className={cn(
          'w-full justify-start text-start font-normal group',
          !props.value && 'text-muted-foreground',
          props.error && 'border-error',
          props.className
        )}
      >
        <CalendarIcon className="size-4 text-muted-foreground" />
        <span className="flex-1">
          {props.value ? formatDisplayDate(props.value) : props.placeholder}
        </span>
        {props.value && (
          <span
            role="button"
            tabIndex={0}
            onClick={handleClear}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleClear(e as unknown as React.MouseEvent);
              }
            }}
            className="opacity-0 group-hover:opacity-100 hover:text-foreground transition-opacity"
          >
            <XIcon className="size-4 text-muted-foreground" />
          </span>
        )}
      </Button>
      {open &&
        ReactDOM.createPortal(
          <div
            data-variable-dropdown
            className="fixed inset-0"
            style={{ zIndex: 9998, pointerEvents: 'none' }}
          >
            <div
              className={cn(
                'absolute inset-0 bg-black/20 backdrop-blur-[1px] transition-opacity duration-150 ease-out',
                isVisible ? 'opacity-100' : 'opacity-0'
              )}
              style={{ pointerEvents: 'auto' }}
              onClick={handleBackdropClick}
              onPointerDown={handleBackdropClick}
              onMouseDown={(e) => e.preventDefault()}
            />
            {position && (
              <div
                ref={pickerRef}
                style={{
                  ...positionStyle,
                  zIndex: 9999,
                  pointerEvents: 'auto'
                }}
                className={cn(
                  'fixed bg-background-base rounded-xl shadow-xl border-2 border-border-dark w-fit transition-all duration-150 ease-out',
                  opensUpward ? 'origin-bottom' : 'origin-top',
                  isVisible
                    ? 'opacity-100 translate-y-0 scale-100'
                    : opensUpward
                      ? 'opacity-0 translate-y-2 scale-95'
                      : 'opacity-0 -translate-y-2 scale-95'
                )}
                onMouseDown={(e) => e.stopPropagation()}
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-base font-semibold text-foreground ms-2">
                      {datePicker.monthName}
                    </span>
                    <div className="flex items-center gap-x-1">
                      <IconButton
                        type="button"
                        variant="ghost"
                        size="iconXs"
                        icon={CaretLeftIcon}
                        iconProps={{
                          className: 'w-4 h-4 rtl:rotate-180',
                          weight: 'regular'
                        }}
                        tooltip={t('common.tooltips.previousMonth')}
                        onClick={datePicker.prevMonth}
                      />
                      <IconButton
                        type="button"
                        variant="ghost"
                        size="iconXs"
                        icon={CaretRightIcon}
                        iconProps={{
                          className: 'w-4 h-4 rtl:rotate-180',
                          weight: 'regular'
                        }}
                        tooltip={t('common.tooltips.nextMonth')}
                        onClick={datePicker.nextMonth}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-7 gap-1 mb-2">
                    {WEEK_DAY_KEYS.map((dayKey) => (
                      <div
                        key={dayKey}
                        className="w-9 h-6 flex items-center justify-center text-sm font-medium text-muted-foreground"
                      >
                        {t(`common.dateTimePicker.weekDays.${dayKey}`)}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-1">
                    {datePicker.prevMonthTrailingDays.map((day) => {
                      const selected = datePicker.isSelectedDay(day, -1);
                      const today = datePicker.isToday(day, -1);

                      return (
                        <button
                          key={`prev-${day}`}
                          type="button"
                          onClick={() =>
                            datePicker.handleDateSelectWithOffset(day, -1)
                          }
                          className={cn(
                            'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl cursor-pointer',
                            selected
                              ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                              : today
                                ? 'text-primary/50 font-medium hover:bg-secondary-hover ring-1 ring-primary/30 hover:ring-primary/50'
                                : 'text-muted-foreground/50 hover:bg-secondary-hover hover:ring-1 hover:ring-primary hover:text-muted-foreground'
                          )}
                        >
                          <span>{day}</span>
                          {today && (
                            <span
                              className={cn(
                                'w-1 h-1 rounded-xl -mt-0.5',
                                selected
                                  ? 'bg-primary-foreground'
                                  : 'bg-primary/50'
                              )}
                            />
                          )}
                        </button>
                      );
                    })}
                    {Array.from({ length: datePicker.daysInMonth }).map(
                      (_, i) => {
                        const day = i + 1;
                        const selected = datePicker.isSelectedDay(day);
                        const today = datePicker.isToday(day);

                        return (
                          <button
                            key={day}
                            type="button"
                            onClick={() => datePicker.handleDateSelect(day)}
                            className={cn(
                              'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl cursor-pointer',
                              selected
                                ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                                : today
                                  ? 'text-primary font-medium hover:bg-secondary-hover ring-1 ring-primary/50 hover:ring-primary'
                                  : 'text-foreground hover:bg-secondary-hover hover:ring-1 hover:ring-primary'
                            )}
                          >
                            <span>{day}</span>
                            {today && (
                              <span
                                className={cn(
                                  'w-1 h-1 rounded-xl -mt-0.5',
                                  selected
                                    ? 'bg-primary-foreground'
                                    : 'bg-primary'
                                )}
                              />
                            )}
                          </button>
                        );
                      }
                    )}
                    {datePicker.nextMonthLeadingDays.map((day) => {
                      const selected = datePicker.isSelectedDay(day, 1);
                      const today = datePicker.isToday(day, 1);

                      return (
                        <button
                          key={`next-${day}`}
                          type="button"
                          onClick={() =>
                            datePicker.handleDateSelectWithOffset(day, 1)
                          }
                          className={cn(
                            'size-8.5 flex flex-col items-center justify-center text-sm rounded-xl cursor-pointer',
                            selected
                              ? 'bg-primary text-primary-foreground font-medium shadow-sm'
                              : today
                                ? 'text-primary/50 font-medium hover:bg-secondary-hover ring-1 ring-primary/30 hover:ring-primary/50'
                                : 'text-muted-foreground/50 hover:bg-secondary-hover hover:ring-1 hover:ring-primary hover:text-muted-foreground'
                          )}
                        >
                          <span>{day}</span>
                          {today && (
                            <span
                              className={cn(
                                'w-1 h-1 rounded-xl -mt-0.5',
                                selected
                                  ? 'bg-primary-foreground'
                                  : 'bg-primary/50'
                              )}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-border-default">
                  <Button
                    type="button"
                    variant="outline"
                    size="smWide"
                    onClick={() => setOpen(false)}
                  >
                    {t('common.dateTimePicker.cancel')}
                  </Button>
                  <Button
                    type="button"
                    variant="primary"
                    size="smWide"
                    onClick={handleApply}
                  >
                    {t('common.dateTimePicker.apply')}
                  </Button>
                </div>
              </div>
            )}
          </div>,
          overlayRootRef.current ?? document.body
        )}
    </>
  );
}
