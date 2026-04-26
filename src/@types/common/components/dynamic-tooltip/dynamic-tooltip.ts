import type { ReactNode } from 'react';
import type { TooltipCreateHandle } from '@/components/ui/tooltip';

export interface DynamicTooltipPayload {
  label: ReactNode;
  width?: number;
}

export type DynamicTooltipHandle = ReturnType<
  typeof TooltipCreateHandle<DynamicTooltipPayload>
>;
