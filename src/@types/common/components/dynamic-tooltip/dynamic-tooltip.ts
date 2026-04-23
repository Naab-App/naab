import type { TooltipCreateHandle } from '@/components/ui/tooltip';
import type { ReactNode } from 'react';

export interface DynamicTooltipPayload {
  label: ReactNode;
  width?: number;
}

export type DynamicTooltipHandle = ReturnType<
  typeof TooltipCreateHandle<DynamicTooltipPayload>
>;
