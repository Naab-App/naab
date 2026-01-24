import type { ButtonProps } from '@/components/ui/button';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

interface LimitedButtonProps extends ButtonProps {
  disabledReason?: string | null;
}

export function LimitedButton(props: LimitedButtonProps) {
  const { disabledReason, disabled, className, children, ...buttonProps } =
    props;
  const isDisabledWithReason = disabled && !!disabledReason;
  if (isDisabledWithReason) {
    return (
      <Tooltip>
        <TooltipTrigger
          className={cn(
            buttonVariants({
              variant: props.variant ?? 'primary',
              size: props.size ?? 'lg',
              disabled: true
            }),
            'cursor-not-allowed pointer-events-auto',
            className
          )}
        >
          {children}
        </TooltipTrigger>
        <TooltipContent variant="error" className="max-w-xs">
          {disabledReason}
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Button disabled={disabled} className={className} {...buttonProps}>
      {children}
    </Button>
  );
}
