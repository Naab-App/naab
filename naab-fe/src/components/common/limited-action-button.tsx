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
  const pressHandlers = isDisabledWithReason
    ? {}
    : mouseImmediatePress.bindPress(onClick);

  if (isMobile) {
    return (
      <LimitedButton
        {...pressHandlers}
        kind="icon"
        disabled={isDisabledWithReason}
        disabledReason={isDisabledWithReason ? disabledReason : undefined}
        variant="primary"
        size="iconMd"
        icon={Icon ?? null}
        iconProps={{ weight: 'regular', className: 'size-4.5' }}
        tooltip={isDisabledWithReason ? undefined : label}
        loading={isDisabledWithReason ? undefined : loading}
      />
    );
  }

  return (
    <LimitedButton
      {...pressHandlers}
      variant="primary"
      size="lgTall"
      className={DESKTOP_ACTION_BUTTON_CLASS}
      disabled={isDisabledWithReason}
      disabledReason={isDisabledWithReason ? disabledReason : undefined}
      prefixIcon={isDisabledWithReason ? undefined : Icon}
      prefixIconProps={
        isDisabledWithReason
          ? undefined
          : { weight: 'regular', className: 'size-5' }
      }
      loading={isDisabledWithReason ? undefined : loading}
    >
      {isDisabledWithReason && Icon && (
        <Icon weight="regular" className="size-4.5 md:size-5" />
      )}
      <TruncateText className="text-inherit">{label}</TruncateText>
    </LimitedButton>
  );
}
