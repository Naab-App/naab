import type { ComponentProps } from 'react';
import type { DynamicTooltipProvider } from '@/components/common/dynamic-tooltip';

export type DynamicTooltipPositionSide = NonNullable<
  ComponentProps<typeof DynamicTooltipProvider>['side']
>;
