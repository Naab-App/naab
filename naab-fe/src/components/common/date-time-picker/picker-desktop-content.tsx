import * as React from 'react';
import * as ReactDOM from 'react-dom';
import type { PickerDesktopContentProps } from '@/@types/common/components/date-time-picker/picker-desktop-content';
import { useTranslation } from 'react-i18next';
import { DateTimeInput } from '@/components/common/date-time-input/date-time-input';
import { CalendarPicker } from '@/components/common/date-time-picker/calendar-picker';
import { DurationInput } from '@/components/common/date-time-picker/duration-input';
import { DurationTiles } from '@/components/common/date-time-picker/duration-tiles';
import { PickerConflictError } from '@/components/common/date-time-picker/picker-conflict-error';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';

function buildPositionStyle(
  position: NonNullable<PickerDesktopContentProps['position']>
): React.CSSProperties {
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

  return positionStyle;
}

export function PickerDesktopContent(props: PickerDesktopContentProps) {
  const { t } = useTranslation();

  if (!props.position) return null;

  return ReactDOM.createPortal(
    <>
      <div
        data-dms-floating-overlay=""
        data-state={props.open && props.shouldAnimate ? 'open' : 'closed'}
        className="fixed inset-0 bg-black/20 backdrop-blur-[1px] transition-opacity duration-100 pointer-events-auto data-[state=open]:opacity-100 data-[state=closed]:opacity-0"
        style={{ zIndex: 60 }}
        onClick={props.handleBackdropClick}
      />
      <div
        ref={props.pickerRef}
        data-dms-floating-overlay=""
        data-state={props.open && props.shouldAnimate ? 'open' : 'closed'}
        dir={props.direction}
        style={{ ...buildPositionStyle(props.position), zIndex: 61 }}
        className={cn(
          'fixed bg-background-base rounded-xl shadow-xl border-2 border-border-dark overflow-hidden w-fit pointer-events-auto',
          'transition-all duration-100 data-[state=open]:opacity-100 data-[state=open]:translate-y-0 data-[state=closed]:opacity-0 data-[state=closed]:translate-y-1',
          props.className
        )}
        onClick={(e) => e.stopPropagation()}
        onTransitionEnd={props.handleAnimationEnd}
      >
        <div className="flex">
          <div className="flex flex-col w-[296px] shrink-0">
            {props.showInput && (
              <div className="px-4 pt-4">
                <DateTimeInput
                  ref={props.dateTimeInputRef}
                  date={props.dateTimePicker.selectedDate}
                  hours={props.dateTimePicker.hours}
                  minutes={props.dateTimePicker.minutes}
                  onDateInput={props.dateTimePicker.handleFlexibleDateInput}
                  onTimeInput={props.dateTimePicker.handleFlexibleTimeInput}
                  onApply={props.handleApply}
                  onTimeNext={props.handleTimeNext}
                  dateError={props.dateTimePicker.dateInputError}
                  timeError={props.dateTimePicker.timeInputError}
                  autoFocus
                  showDate={props.includesDate}
                  showTime={props.includesTime}
                  direction={props.direction}
                  forceTextStart={props.forceTextStart}
                  className="w-full"
                />
              </div>
            )}
            {props.includesDate && (
              <CalendarPicker
                dateTimePicker={props.dateTimePicker}
                direction={props.direction}
              />
            )}
          </div>
          {props.showDuration && (
            <>
              <div className="w-px bg-border my-4" />
              <div className="flex flex-col p-4 w-[200px] shrink-0 max-h-94 overflow-y-auto">
                <div className="flex flex-col gap-1 mb-4">
                  <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default hover:border-border-dark focus-within:border-border-dark">
                    <DurationInput
                      ref={props.durationInputRef}
                      dateTimePicker={props.dateTimePicker}
                      onPrev={props.handleDurationPrev}
                      onApply={props.handleApply}
                      direction={props.direction}
                    />
                  </div>
                </div>
                <DurationTiles
                  selectedDuration={props.dateTimePicker.selectedDuration}
                  onSelect={props.dateTimePicker.handleDurationSelect}
                />
              </div>
            </>
          )}
        </div>
        {props.conflictError && (
          <PickerConflictError error={props.conflictError} compact />
        )}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-border-default">
          <Button
            type="button"
            variant="outline"
            size="smWide"
            onClick={props.handleCancel}
            disabled={props.isChecking}
          >
            {t('common.dateTimePicker.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="smWide"
            onClick={props.handleApply}
            disabled={props.isDurationMissing}
            loading={props.isChecking}
          >
            {t('common.dateTimePicker.apply')}
          </Button>
        </div>
      </div>
    </>,
    document.body
  );
}
