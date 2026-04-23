import type { DynamicTooltipProvider } from '@/components/common/dynamic-tooltip';
import type { ComponentProps } from 'react';

export type DynamicTooltipPositionSide = NonNullable<
  ComponentProps<typeof DynamicTooltipProvider>['side']
>;
