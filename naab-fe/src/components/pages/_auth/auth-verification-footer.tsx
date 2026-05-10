import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';

const AUTH_PAGE_FOOTER_LINK_CLASS =
  'inline-flex h-6 min-h-6 max-h-6 w-fit items-center justify-start rounded-lg p-0 text-start text-sm leading-6 font-medium text-text-primary opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline focus-visible:outline-none';
const AUTH_PAGE_FOOTER_TEXT_CLASS = 'inline-flex h-6 items-center leading-6';
const AUTH_PAGE_FOOTER_BUTTON_LABEL_CLASS =
  'inline-flex h-6 min-w-0 items-center leading-6';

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

function getResendCooldownMinWidthClassName(secondsRemaining: number) {
  if (secondsRemaining >= 10 && secondsRemaining <= 99) {
    return 'min-w-[112px]';
  }
  if (secondsRemaining >= 1 && secondsRemaining <= 9) {
    return 'min-w-[100px]';
  }

  return undefined;
}

export function AuthVerificationFooter(props: AuthVerificationFooterProps) {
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
                  {`${props.resendLabel} (${Math.max(
                    1,
                    props.resendCooldownSecondsRemaining
                  )})`}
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
