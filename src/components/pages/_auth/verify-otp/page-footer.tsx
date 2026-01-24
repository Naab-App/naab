import { useTranslation } from 'react-i18next';

import { CountDown } from '@/components/common';
import { Button } from '@/components/ui/button';
import type { VerifyOtpHook } from '@/hooks/pages/_auth';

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
        className="w-full font-medium"
        disabled={
          !verifyOtp.isOtpComplete ||
          verifyOtp.form.formState.isSubmitting ||
          verifyOtp.isVerifying
        }
        loading={verifyOtp.isVerifying}
        loadingProps={{ color: 'white' }}
      >
        {buttonText}
      </Button>
      <div className="flex items-center justify-center text-sm text-text-tertiary">
        {!verifyOtp.hasEmail ? (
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
            size="link"
            className="text-sm"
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
