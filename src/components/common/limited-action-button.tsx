import type { DataTableAction } from '@/@types/common/data-table';
import { LimitedButton } from '@/components/common/limited-button';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';

interface LimitedActionButtonProps {
  action: DataTableAction;
}

export function LimitedActionButton(props: LimitedActionButtonProps) {
  const Icon = props.action.icon;
  const { isMobile } = useBreakpoint();
  const mouseImmediatePress = useMouseImmediatePress();

  if (props.action.disabled && props.action.disabledReason) {
    if (isMobile) {
      return (
        <LimitedButton
          kind="icon"
          disabled
          disabledReason={props.action.disabledReason}
          variant="primary"
          size="iconMd"
          icon={Icon ?? null}
          iconProps={{ weight: 'regular', className: 'size-4.5 md:size-5' }}
        />
      );
    }

    return (
      <LimitedButton
        disabled
        disabledReason={props.action.disabledReason}
        variant="primary"
        size="lgTall"
      >
        {Icon && <Icon weight="regular" className="size-4.5 md:size-5" />}
        {props.action.label}
      </LimitedButton>
    );
  }

  if (isMobile) {
    const mobileActionPress = mouseImmediatePress.bindPress((_event) =>
      props.action.onClick()
    );

    return (
      <LimitedButton
        kind="icon"
        variant="primary"
        size="iconMd"
        icon={Icon ?? null}
        iconProps={{ weight: 'regular', className: 'size-4.5' }}
        tooltip={props.action.label}
        onPointerDown={mobileActionPress.onPointerDown}
        onPointerUp={mobileActionPress.onPointerUp}
        onPointerCancel={mobileActionPress.onPointerCancel}
        onClick={mobileActionPress.onClick}
        loading={props.action.loading}
      />
    );
  }

  const desktopActionPress = mouseImmediatePress.bindPress((_event) =>
    props.action.onClick()
  );

  return (
    <LimitedButton
      variant="primary"
      size="lgTall"
      onPointerDown={desktopActionPress.onPointerDown}
      onPointerUp={desktopActionPress.onPointerUp}
      onPointerCancel={desktopActionPress.onPointerCancel}
      onClick={desktopActionPress.onClick}
      prefixIcon={props.action.icon}
      prefixIconProps={{ weight: 'regular', className: 'size-5' }}
      loading={props.action.loading}
    >
      {props.action.label}
    </LimitedButton>
  );
}
