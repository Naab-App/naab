import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { useTranslation } from 'react-i18next';
import { AgePickerHeader } from '@/components/common/age-picker/age-picker-header';
import { YearGridPanel } from '@/components/common/age-picker/year-grid-panel';
import { CalendarPicker } from '@/components/common/date-time-picker/calendar-picker';
import { Button } from '@/components/ui/button';
import type { UseAgePickerReturn } from '@/hooks/common/use-age-picker';
import { cn } from '@/utils/common/cn';

type ActiveSegment = 'year' | 'monthDay';

interface PickerPosition {
  top?: number;
  bottom?: number;
  left: number;
  transformX: 'center' | 'left' | 'right';
}

interface AgePickerDesktopContentProps {
  open: boolean;
  shouldAnimate: boolean;
  position: PickerPosition | null;
  direction: 'ltr' | 'rtl';
  className?: string;
  agePicker: UseAgePickerReturn;
  activeSegment: ActiveSegment;
  onActiveSegmentChange: (segment: ActiveSegment) => void;
  pickerRef: React.RefObject<HTMLDivElement | null>;
  handleBackdropClick: () => void;
  handleCancel: () => void;
  handleApply: () => void;
  handleAnimationEnd: (e: React.TransitionEvent) => void;
  forceTextStart?: boolean;
}

export function AgePickerDesktopContent(props: AgePickerDesktopContentProps) {
  const { t } = useTranslation();

  if (!props.position) return null;

  const positionStyle: React.CSSProperties = {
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

  const selectedYear = props.agePicker.selectedDate?.getFullYear() ?? null;

  return ReactDOM.createPortal(
    <>
      <div
        data-dms-floating-overlay=""
        data-state={props.open && props.shouldAnimate ? 'open' : 'closed'}
        className="fixed inset-0 bg-black/20 backdrop-blur-[1px] transition-opacity duration-150 pointer-events-auto data-[state=open]:opacity-100 data-[state=closed]:opacity-0"
        style={{ zIndex: 60 }}
        onClick={props.handleBackdropClick}
      />
      <div
        ref={props.pickerRef}
        data-dms-floating-overlay=""
        data-state={props.open && props.shouldAnimate ? 'open' : 'closed'}
        dir={props.direction}
        style={{ ...positionStyle, zIndex: 61 }}
        className={cn(
          'fixed bg-background-base rounded-xl shadow-xl border-2 border-border-dark overflow-hidden w-fit pointer-events-auto',
          'transition-all duration-150 data-[state=open]:opacity-100 data-[state=open]:translate-y-0 data-[state=closed]:opacity-0 data-[state=closed]:translate-y-2',
          props.className
        )}
        onClick={(e) => e.stopPropagation()}
        onTransitionEnd={props.handleAnimationEnd}
      >
        <div className="flex flex-col w-[296px] shrink-0">
          <div className="px-4 pt-4">
            <AgePickerHeader
              agePicker={props.agePicker}
              onActiveSegmentChange={props.onActiveSegmentChange}
              forceTextStart={props.forceTextStart}
            />
          </div>
          <div className="min-h-[336px] flex flex-col">
            {props.activeSegment === 'year' ? (
              <YearGridPanel
                years={props.agePicker.yearGridYears}
                selectedYear={selectedYear}
                onSelectYear={props.agePicker.selectYearFromGrid}
                onShiftWindow={props.agePicker.shiftYearWindow}
                canShiftBack={props.agePicker.canShiftYearWindowBack}
                direction={props.direction}
                minYear={props.agePicker.minYear}
              />
            ) : (
              <CalendarPicker
                dateTimePicker={props.agePicker}
                direction={props.direction}
                lockYear={props.agePicker.lockedYear}
                monthHeaderLabel={props.agePicker.monthNameLong}
              />
            )}
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-border-default">
          <Button
            type="button"
            variant="outline"
            size="smWide"
            onClick={props.handleCancel}
          >
            {t('common.dateTimePicker.cancel')}
          </Button>
          <Button
            type="button"
            variant="primary"
            size="smWide"
            onClick={props.handleApply}
          >
            {t('common.dateTimePicker.apply')}
          </Button>
        </div>
      </div>
    </>,
    document.body
  );
}
