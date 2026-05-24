import type { RefObject, TransitionEvent } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import { DateTimeInput } from '@/components/common/date-time-input/date-time-input';
import { CalendarPicker } from '@/components/common/date-time-picker/calendar-picker';
import { DurationInput } from '@/components/common/date-time-picker/duration-input';
import { DurationTiles } from '@/components/common/date-time-picker/duration-tiles';
import { PickerConflictError } from '@/components/common/date-time-picker/picker-conflict-error';
import { Button } from '@/components/ui/button';
import type { DateTimePickerResultHook } from '@/hooks/common/date-time-picker';
import { cn } from '@/utils/common/cn';
import type { FloatingPickerPosition } from '@/utils/common/floating-picker';
import type { LocalizedMessage } from '@/utils/common/localized-message';

interface PickerDesktopContentProps {
  open: boolean;
  shouldAnimate: boolean;
  position: FloatingPickerPosition | null;
  direction: 'ltr' | 'rtl';
  className?: string;
  includesDate: boolean;
  includesTime: boolean;
  showInput: boolean;
  showDuration: boolean;
  dateTimePicker: DateTimePickerResultHook;
  dateTimeInputRef: RefObject<{
    focusTime: () => void;
    focusDate: () => void;
  } | null>;
  durationInputRef: RefObject<{ focus: () => void } | null>;
  pickerRef: RefObject<HTMLDivElement | null>;
  handleTimeNext: () => void;
  handleDurationPrev: () => void;
  handleBackdropClick: () => void;
  handleCancel: () => void;
  handleApply: () => void;
  handleAnimationEnd: (e: TransitionEvent) => void;
  isDurationMissing: boolean;
  isChecking: boolean;
  conflictError: LocalizedMessage | string | null;
  forceTextStart?: boolean;
}

export function PickerDesktopContent(props: PickerDesktopContentProps) {
  const { t } = useTranslation();

  if (!props.position) return null;

  const overlayState =
    props.open && props.shouldAnimate ? 'open' : 'closed';
  const picker = props.dateTimePicker;
  const positionStyle: CSSProperties = {
    left: props.position.left
  };

  if (props.position.transformX === 'center') {
    positionStyle.transform = 'translateX(-50%)';
  } else if (props.position.transformX === 'right') {
    positionStyle.transform = 'translateX(-100%)';
  }

  if (props.position.top !== undefined) {
    positionStyle.top = props.position.top;
  }
  if (props.position.bottom !== undefined) {
    positionStyle.bottom = props.position.bottom;
  }

  return createPortal(
    <>
      <div
        data-dms-floating-overlay=""
        data-state={overlayState}
        className="fixed inset-0 bg-black/20 backdrop-blur-[1px] transition-opacity duration-100 pointer-events-auto data-[state=open]:opacity-100 data-[state=closed]:opacity-0"
        style={{ zIndex: 60 }}
        onClick={props.handleBackdropClick}
      />
      <div
        ref={props.pickerRef}
        data-dms-floating-overlay=""
        data-state={overlayState}
        dir={props.direction}
        style={{
          left: position.left,
          ...(horizontalTransform ? { transform: horizontalTransform } : {}),
          ...(position.top !== undefined ? { top: position.top } : {}),
          ...(position.bottom !== undefined
            ? { bottom: position.bottom }
            : {}),
          zIndex: 61
        }}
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
                  date={picker.selectedDate}
                  hours={picker.hours}
                  minutes={picker.minutes}
                  onDateInput={picker.handleFlexibleDateInput}
                  onTimeInput={picker.handleFlexibleTimeInput}
                  onApply={props.handleApply}
                  onTimeNext={props.handleTimeNext}
                  dateError={picker.dateInputError}
                  timeError={picker.timeInputError}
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
                dateTimePicker={picker}
                direction={props.direction}
              />
            )}
          </div>
          {props.showDuration && (
            <>
              <div className="w-px bg-border my-4" />
              <div className="flex flex-col gap-4 p-4 w-[200px] shrink-0 max-h-94 overflow-y-auto">
                <div className="flex items-center gap-3 bg-background-base rounded-lg px-3 py-2 border border-border-default hover:border-border-dark focus-within:border-border-dark">
                  <DurationInput
                    ref={props.durationInputRef}
                    dateTimePicker={picker}
                    onPrev={props.handleDurationPrev}
                    onApply={props.handleApply}
                    direction={props.direction}
                  />
                </div>
                <DurationTiles
                  selectedDuration={picker.selectedDuration}
                  onSelect={picker.handleDurationSelect}
                />
              </div>
            </>
          )}
        </div>
        {props.conflictError && (
          <PickerConflictError error={props.conflictError} />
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
