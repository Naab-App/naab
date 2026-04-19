import type { ReactNode } from 'react';
import type { ButtonProps } from '@/components/ui/button';
import { buttonVariants } from '@/components/ui/button';
import type { IconButtonProps } from '@/components/ui/icon-button';
import { iconButtonVariants } from '@/components/ui/icon-button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common/cn';

type DisabledTooltipButtonProps =
  | ({
      kind?: 'button';
      reason: ReactNode;
    } & Pick<
      ButtonProps,
      'children' | 'className' | 'layout' | 'roundness' | 'size' | 'variant'
    >)
  | ({
      kind: 'icon';
      reason: ReactNode;
    } & Pick<
      IconButtonProps,
      'children' | 'className' | 'roundness' | 'size' | 'variant'
    >);

export function DisabledTooltipButton(props: DisabledTooltipButtonProps) {
  const triggerClassName =
    props.kind === 'icon'
      ? iconButtonVariants({
          variant: props.variant,
          size: props.size,
          roundness: props.roundness,
          disabled: true
        })
      : buttonVariants({
          variant: props.variant,
          size: props.size,
          layout: props.layout,
          roundness: props.roundness,
          disabled: true
        });

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger
          className={cn(
            triggerClassName,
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
