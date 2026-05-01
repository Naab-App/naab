import type { ReactNode } from 'react';
import type { TooltipCreateHandle } from '@/components/ui/tooltip';

export type DynamicTooltipMotionAxis = 'horizontal' | 'vertical';

export interface DynamicTooltipPayload {
  label: ReactNode;
  width?: number;
  triggerId?: string;
}

export type DynamicTooltipHandle = ReturnType<
  typeof TooltipCreateHandle<DynamicTooltipPayload>
>;
