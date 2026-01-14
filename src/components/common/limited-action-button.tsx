import type { DataTableAction } from '@/@types/common/data-table';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { cn } from '@/utils/common';

interface LimitedActionButtonProps {
  action: DataTableAction;
}

export function LimitedActionButton(props: LimitedActionButtonProps) {
  const Icon = props.action.icon;

  if (props.action.disabled && props.action.disabledReason) {
    return (
      <Tooltip>
        <TooltipTrigger
          className={cn(
            buttonVariants({ variant: 'primary', size: 'lgp', disabled: true }),
            'cursor-not-allowed pointer-events-auto'
          )}
        >
          {Icon && <Icon weight="regular" className="size-5" />}
          {props.action.label}
        </TooltipTrigger>
        <TooltipContent variant="error" className="max-w-xs">
          {props.action.disabledReason}
        </TooltipContent>
      </Tooltip>
    );
  }

  return (
    <Button
      variant="primary"
      size="lgp"
      onClick={props.action.onClick}
      prefixIcon={props.action.icon}
      prefixIconProps={{ weight: 'regular', className: 'size-5' }}
      loading={props.action.loading}
    >
      {props.action.label}
    </Button>
  );
}
