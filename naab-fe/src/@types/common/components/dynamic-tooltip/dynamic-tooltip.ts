import type { ReactNode } from 'react';

export type DynamicTooltipMotionAxis = 'horizontal' | 'vertical';

export interface DynamicTooltipPayload {
  label: ReactNode;
  width?: number;
  height?: number;
  triggerId?: string;
}

export interface DynamicTooltipHandle {
  open: (triggerId?: string) => void;
  close: () => void;
  readonly isOpen: boolean;
}
