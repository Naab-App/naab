import { DisabledTooltipButton } from '@/components/common/disabled-tooltip-button';
import type { ButtonProps } from '@/components/ui/button';
import { Button } from '@/components/ui/button';

interface LimitedButtonProps extends ButtonProps {
  disabledReason?: string | null;
}

export function LimitedButton(props: LimitedButtonProps) {
  const { disabledReason, disabled, className, children, ...buttonProps } =
    props;
  const isDisabledWithReason = disabled && !!disabledReason;
  if (isDisabledWithReason) {
    return (
      <DisabledTooltipButton
        reason={disabledReason}
        className={className}
        variant={props.variant}
        size={props.size}
        layout={props.layout}
        weight={props.weight}
        roundness={props.roundness}
      >
        {children}
      </DisabledTooltipButton>
    );
  }

  return (
    <Button disabled={disabled} className={className} {...buttonProps}>
      {children}
    </Button>
  );
}
