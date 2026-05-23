import type * as React from 'react';
import type { LocalizedMessage } from '@/utils/common/localized-message';

export type DateTimePickerMode = 'date' | 'time' | 'datetime';

export interface ConflictCheckParams {
  date: Date;
  durationMinutes: number;
}

export interface DateTimePickerProps {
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
  hideInput?: boolean;
  onBeforeApply?: (
    params: ConflictCheckParams
  ) => Promise<LocalizedMessage | null>;
  forceTextStart?: boolean;
}
