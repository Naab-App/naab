import { CountDown } from '@/components/common/count-down';
import { Button } from '@/components/ui/button';

interface AuthVerificationFooterProps {
  submitLabel: string;
  resendLabel: string;
  resendInLabel: string;
  resendUnavailableLabel: string;
  isSubmitDisabled: boolean;
  isSubmitting: boolean;
  canResend: boolean;
  isResendCooldownActive: boolean;
  resendAvailableAt: Date | null;
  isResending: boolean;
  onResend: () => void;
}

export function AuthVerificationFooter(props: AuthVerificationFooterProps) {
  return (
    <div className="flex w-full flex-col gap-y-4">
      <Button
        variant="primary"
        size="xl"
        type="submit"
        layout="full"
        className="font-medium"
        disabled={props.isSubmitDisabled}
        loading={props.isSubmitting}
      >
        {props.submitLabel}
      </Button>
      <div className="flex items-center justify-center text-sm text-text-tertiary">
        {!props.canResend ? (
          <span>{props.resendUnavailableLabel}</span>
        ) : props.isResendCooldownActive && props.resendAvailableAt ? (
          <span className="flex items-center gap-x-1">
            {props.resendInLabel}
            <CountDown
              targetDate={props.resendAvailableAt}
              className="w-[35px]"
            />
          </span>
        ) : (
          <Button
            type="button"
            variant="link"
            size="sm"
            onClick={props.onResend}
            disabled={props.isResending}
            loading={props.isResending}
          >
            {props.resendLabel}
          </Button>
        )}
      </div>
    </div>
  );
}
