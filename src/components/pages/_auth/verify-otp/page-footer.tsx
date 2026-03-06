import { useTranslation } from 'react-i18next';
import { CountDown } from '@/components/common/count-down';
import { Button } from '@/components/ui/button';
import type { VerifyOtpHook } from '@/hooks/pages/_auth/verify-otp';

interface PageFooterProps {
  verifyOtp: VerifyOtpHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();
  const verifyOtp = props.verifyOtp;
  const buttonText = verifyOtp.isResetPasswordFlow
    ? t('verifyOtp.pageFooter.continueButton')
    : t('verifyOtp.pageFooter.verifyButton');

  return (
    <div className="flex w-full flex-col gap-y-4">
      <Button
        variant="primary"
        size="xl"
        type="submit"
        layout="full"
        weight="medium"
        disabled={!verifyOtp.isOtpComplete || verifyOtp.isVerifying}
        loading={verifyOtp.isVerifying}
      >
        {buttonText}
      </Button>
      <div className="flex items-center justify-center text-sm text-text-tertiary">
        {!verifyOtp.canResend ? (
          <span>{t('verifyOtp.pageFooter.resendUnavailable')}</span>
        ) : verifyOtp.isResendCooldownActive && verifyOtp.resendAvailableAt ? (
          <span className="flex items-center gap-x-1">
            {t('verifyOtp.pageFooter.resendIn')}
            <CountDown
              targetDate={verifyOtp.resendAvailableAt}
              className="w-[35px]"
            />
          </span>
        ) : (
          <Button
            type="button"
            variant="link"
            size="linkSm"
            onClick={verifyOtp.onResend}
            disabled={verifyOtp.isResending}
            loading={verifyOtp.isResending}
          >
            {t('verifyOtp.pageFooter.resendButton')}
          </Button>
        )}
      </div>
    </div>
  );
}
