import { Button } from '@/components/ui/button';
import {
  AUTH_PAGE_FOOTER_BUTTON_LABEL_CLASS,
  AUTH_PAGE_FOOTER_LINK_CLASS,
  AUTH_PAGE_FOOTER_TEXT_CLASS,
  getResendCooldownMinWidthClassName
} from '@/constants/pages/_auth/auth-verification-footer';
import { cn } from '@/utils/common/cn';

interface AuthVerificationFooterProps {
  resendPrompt: string;
  resendLabel: string;
  resendCooldownSecondsRemaining: number;
  resendUnavailableLabel: string;
  canResend: boolean;
  isResendCooldownActive: boolean;
  isResending: boolean;
  onResend: () => void;
}

export function AuthVerificationFooter(props: AuthVerificationFooterProps) {
  const resendCooldownLabel = `${props.resendLabel} (${Math.max(
    1,
    props.resendCooldownSecondsRemaining
  )})`;

  return (
    <div className="flex w-full flex-col gap-y-4">
      <p className="flex h-6 items-center justify-center gap-x-1 text-center text-sm leading-6 text-text-tertiary">
        {!props.canResend ? (
          <span className={AUTH_PAGE_FOOTER_TEXT_CLASS}>
            {props.resendUnavailableLabel}
          </span>
        ) : (
          <>
            <span className={AUTH_PAGE_FOOTER_TEXT_CLASS}>
              {props.resendPrompt}
            </span>
            {props.isResendCooldownActive ? (
              <Button
                type="button"
                variant="link"
                size="sm"
                className={cn(
                  AUTH_PAGE_FOOTER_LINK_CLASS,
                  getResendCooldownMinWidthClassName(
                    props.resendCooldownSecondsRemaining
                  )
                )}
                disabled
              >
                <span className={AUTH_PAGE_FOOTER_BUTTON_LABEL_CLASS}>
                  {resendCooldownLabel}
                </span>
              </Button>
            ) : (
              <Button
                type="button"
                variant="link"
                size="sm"
                className={AUTH_PAGE_FOOTER_LINK_CLASS}
                onClick={props.onResend}
                disabled={props.isResending}
                loading={props.isResending}
              >
                <span className={AUTH_PAGE_FOOTER_BUTTON_LABEL_CLASS}>
                  {props.resendLabel}
                </span>
              </Button>
            )}
          </>
        )}
      </p>
    </div>
  );
}
