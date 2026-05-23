import type * as React from 'react';
import type { PickerContentBaseProps } from '@/@types/common/components/date-time-picker/picker-shared';
import type { FloatingPickerPosition } from '@/utils/common/floating-picker';

export interface PickerDesktopContentProps extends PickerContentBaseProps {
  open: boolean;
  shouldAnimate: boolean;
  position: FloatingPickerPosition | null;
  className?: string;
  pickerRef: React.RefObject<HTMLDivElement | null>;
  handleBackdropClick: () => void;
  handleAnimationEnd: (e: React.TransitionEvent) => void;
}
