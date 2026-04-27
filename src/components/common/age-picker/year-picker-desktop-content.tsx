import * as React from 'react';
import { AgePickerHeader } from '@/components/common/age-picker/age-picker-header';
import { AgePickerOverlayShell } from '@/components/common/age-picker/age-picker-overlay-shell';
import { YearGridPanel } from '@/components/common/age-picker/year-grid-panel';
import type { AgePickerResultHook } from '@/hooks/common/age-picker';
import type { FloatingPickerPosition } from '@/utils/common/floating-picker';

interface YearPickerDesktopContentProps {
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
  forceTextStart?: boolean;
}

export function YearPickerDesktopContent(props: YearPickerDesktopContentProps) {
  const selectedYear = props.agePicker.selectedDate?.getFullYear() ?? null;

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
      <div className="px-4 pt-4">
        <AgePickerHeader
          agePicker={props.agePicker}
          segment="year"
          onApply={props.handleApply}
          forceTextStart={props.forceTextStart}
        />
      </div>
      <div className="min-h-[280px] flex flex-col pt-3">
        <YearGridPanel
          years={props.agePicker.yearGridYears}
          selectedYear={selectedYear}
          onSelectYear={props.agePicker.selectYearFromGrid}
          onShiftWindow={props.agePicker.shiftYearWindow}
          canShiftBack={props.agePicker.canShiftYearWindowBack}
          direction={props.direction}
          minYear={props.agePicker.minYear}
        />
      </div>
    </AgePickerOverlayShell>
  );
}
