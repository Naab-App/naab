import type { DataTableAction } from '@/@types/common/data-table';
import { LimitedButton } from '@/components/common/limited-button';
import { TruncateText } from '@/components/common/truncate-text';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useMouseImmediatePress } from '@/hooks/common/mouse-immediate-press';

interface LimitedActionButtonProps {
  action: DataTableAction;
}

const DESKTOP_ACTION_BUTTON_CLASS = 'min-inline-fit shrink-0 whitespace-nowrap';

export function LimitedActionButton(props: LimitedActionButtonProps) {
  const {
    disabled,
    disabledReason,
    icon: Icon,
    label,
    loading,
    onClick
  } = props.action;
  const { isMobile } = useBreakpoint();
  const mouseImmediatePress = useMouseImmediatePress();
  const isDisabledWithReason = Boolean(disabled && disabledReason);

  if (isMobile) {
    const mobileActionPress = isDisabledWithReason
      ? {}
      : mouseImmediatePress.bindPress(onClick);

    return (
      <LimitedButton
        {...mobileActionPress}
        kind="icon"
        disabled={isDisabledWithReason}
        disabledReason={isDisabledWithReason ? disabledReason : undefined}
        variant="primary"
        size="iconMd"
        icon={Icon ?? null}
        iconProps={{
          weight: 'regular',
          className: isDisabledWithReason ? 'size-4.5 md:size-5' : 'size-4.5'
        }}
        tooltip={isDisabledWithReason ? undefined : label}
        loading={isDisabledWithReason ? undefined : loading}
      />
    );
  }

  if (isDisabledWithReason) {
    return (
      <LimitedButton
        disabled
        disabledReason={disabledReason}
        variant="primary"
        size="lgTall"
        className={DESKTOP_ACTION_BUTTON_CLASS}
      >
        {Icon && <Icon weight="regular" className="size-4.5 md:size-5" />}
        <TruncateText className="text-inherit">{label}</TruncateText>
      </LimitedButton>
    );
  }

  const desktopActionPress = mouseImmediatePress.bindPress(onClick);

  return (
    <LimitedButton
      {...desktopActionPress}
      variant="primary"
      size="lgTall"
      className={DESKTOP_ACTION_BUTTON_CLASS}
      prefixIcon={Icon}
      prefixIconProps={{ weight: 'regular', className: 'size-5' }}
      loading={loading}
    >
      <TruncateText className="text-inherit">{label}</TruncateText>
    </LimitedButton>
  );
}
