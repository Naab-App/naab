import type { DataTableAction } from '@/@types/common/data-table';
import { DisabledTooltipButton } from '@/components/common/disabled-tooltip-button';
import { Button } from '@/components/ui/button';
import { IconButton } from '@/components/ui/icon-button';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { usePermissions } from '@/hooks/common/use-permissions';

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
      <DisabledTooltipButton
        reason={props.action.disabledReason}
        variant="primary"
        size={isMobile ? 'iconMd' : 'lgp'}
      >
        {Icon && <Icon weight="regular" className="size-4.5 md:size-5" />}
        {!isMobile && props.action.label}
      </DisabledTooltipButton>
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
