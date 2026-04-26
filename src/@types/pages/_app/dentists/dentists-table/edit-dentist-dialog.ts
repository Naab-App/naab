import type { ComponentProps } from 'react';
import type { PopoverContent } from '@/components/ui/popover';

export type PopoverOutsideInteractionEvent = Parameters<
  NonNullable<ComponentProps<typeof PopoverContent>['onInteractOutside']>
>[0];
