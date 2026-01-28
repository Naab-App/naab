import type { DataTableAction } from '@/@types/common/data-table';

import { Button, buttonVariants } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint, usePermissions } from '@/hooks/common';
import { cn } from '@/utils/common';

interface LimitedActionButtonProps {
  action: DataTableAction;
}

export function LimitedActionButton(props: LimitedActionButtonProps) {
  const Icon = props.action.icon;
  const { isMobile } = useBreakpoint();
  const { hasPermission } = usePermissions();

  if (props.action.permission && !hasPermission(props.action.permission)) {
    return null;
  }

  if (props.action.disabled && props.action.disabledReason) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger
            className={cn(
              buttonVariants({
                variant: 'primary',
                size: isMobile ? 'equal' : 'lgp',
                disabled: true
              }),
              'cursor-not-allowed pointer-events-auto',
              isMobile && 'size-9'
            )}
          >
            {Icon && <Icon weight="regular" className="size-4.5 md:size-5" />}
            {!isMobile && props.action.label}
          </TooltipTrigger>
          <TooltipContent variant="error" className="max-w-xs">
            {props.action.disabledReason}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    );
  }

  // On mobile, show icon-only button with tooltip
  if (isMobile) {
    return (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger>
            <Button
              variant="primary"
              size="equal"
              className="size-9"
              onClick={props.action.onClick}
              loading={props.action.loading}
              aria-label={props.action.label}
            >
              {Icon && <Icon weight="regular" className="size-4.5" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{props.action.label}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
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
