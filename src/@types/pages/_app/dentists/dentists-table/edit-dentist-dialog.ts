import type { PopoverContent } from '@/components/ui/popover';
import type { ComponentProps } from 'react';

export type PopoverOutsideInteractionEvent = Parameters<
  NonNullable<ComponentProps<typeof PopoverContent>['onInteractOutside']>
>[0];
