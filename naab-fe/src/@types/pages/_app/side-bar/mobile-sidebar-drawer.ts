import type { ComponentProps } from 'react';
import type { DynamicTooltipProvider } from '@/components/common/dynamic-tooltip-stable';

export type DynamicTooltipPositionSide = NonNullable<
  ComponentProps<typeof DynamicTooltipProvider>['side']
>;
