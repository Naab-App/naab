import * as React from 'react';
import { AgePickerOverlayShell } from '@/components/common/age-picker/age-picker-overlay-shell';
import { CalendarPicker } from '@/components/common/date-time-picker/calendar-picker';
import type { AgePickerResultHook } from '@/hooks/common/age-picker';
import type { FloatingPickerPosition } from '@/utils/common/floating-picker';

interface AgePickerDesktopContentProps {
  open: boolean;
  shouldAnimate: boolean;
  position: FloatingPickerPosition | null;
  direction: 'ltr' | 'rtl';
  className?: string;
  agePicker: AgePickerResultHook;
  pickerRef: React.RefObject<HTMLDivElement | null>;
  handleBackdropClick: () => void;
  handleCancel: () => void;
  handleApply: () => void;
  handleAnimationEnd: (e: React.TransitionEvent) => void;
}

export function AgePickerDesktopContent(props: AgePickerDesktopContentProps) {
  return (
    <AgePickerOverlayShell
      open={props.open}
      shouldAnimate={props.shouldAnimate}
      position={props.position}
      direction={props.direction}
      className={props.className}
      pickerRef={props.pickerRef}
      handleBackdropClick={props.handleBackdropClick}
      handleCancel={props.handleCancel}
      handleApply={props.handleApply}
      handleAnimationEnd={props.handleAnimationEnd}
    >
      <div className="min-h-[336px] flex flex-col">
        <CalendarPicker
          dateTimePicker={props.agePicker}
          direction={props.direction}
          lockYear={props.agePicker.lockedYear}
          monthHeaderLabel={props.agePicker.monthNameLong}
        />
      </div>
    </AgePickerOverlayShell>
  );
}
