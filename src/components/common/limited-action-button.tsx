import type { DataTableAction } from '@/@types/common/data-table';
import { Button, buttonVariants } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { usePermissions } from '@/hooks/common/use-permissions';
import { cn } from '@/utils/common/cn';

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
                size: isMobile ? 'iconMd' : 'lgp',
                disabled: true
              }),
              'cursor-not-allowed pointer-events-auto'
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

  if (isMobile) {
    return (
      <IconButton
        variant="primary"
        size="iconMd"
        icon={Icon ?? null}
        iconProps={{ weight: 'regular', className: 'size-4.5' }}
        tooltip={props.action.label}
        onClick={props.action.onClick}
        loading={props.action.loading}
      />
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
