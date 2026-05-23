import type { PickerContentBaseProps } from '@/@types/common/components/date-time-picker/picker-shared';

export type MobileTab = 'date' | 'time' | 'duration';

export interface PickerMobileContentProps extends PickerContentBaseProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}
