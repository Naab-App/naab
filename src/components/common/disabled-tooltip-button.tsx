import type { ReactNode } from 'react';
import type { ButtonProps } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

interface DisabledTooltipButtonProps extends Pick<
  ButtonProps,
  | 'children'
  | 'className'
  | 'layout'
  | 'roundness'
  | 'size'
  | 'variant'
  | 'weight'
> {
  reason: ReactNode;
}

export function DisabledTooltipButton(props: DisabledTooltipButtonProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          className={cn(
            buttonVariants({
              variant: props.variant,
              size: props.size,
              layout: props.layout,
              weight: props.weight,
              roundness: props.roundness,
              disabled: true
            }),
            'cursor-not-allowed pointer-events-auto',
            props.variant === 'success' &&
              'border-transparent hover:border-transparent active:border-transparent',
            props.className
          )}
        >
          {props.children}
        </TooltipTrigger>
        <TooltipContent variant="error" className="max-w-xs">
          {props.reason}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
