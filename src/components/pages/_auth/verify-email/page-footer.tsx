import { useTranslation } from 'react-i18next';

import { CountDown } from '@/components/common';
import { Button } from '@/components/ui/button';
import type { VerifyEmailHook } from '@/hooks/pages/_auth';

interface PageFooterProps {
  verifyEmail: VerifyEmailHook;
}

export function PageFooter(props: PageFooterProps) {
  const { t } = useTranslation();
  const verifyEmail = props.verifyEmail;

  return (
    <div className="flex w-full flex-col gap-y-4">
      <Button
        variant="primary"
        size="xl"
        type="submit"
        className="w-full font-medium"
        disabled={
          !verifyEmail.isOtpComplete ||
          verifyEmail.form.formState.isSubmitting ||
          verifyEmail.isVerifying
        }
        loading={verifyEmail.isVerifying}
        loadingProps={{ color: 'white' }}
      >
        {t('verifyEmail.pageFooter.verifyButton')}
      </Button>
      <div className="flex items-center justify-center text-sm text-text-tertiary">
        {!verifyEmail.hasEmail ? (
          <span>{t('verifyEmail.pageFooter.resendUnavailable')}</span>
        ) : verifyEmail.isResendCooldownActive &&
          verifyEmail.resendAvailableAt ? (
          <span className="flex items-center gap-x-1">
            {t('verifyEmail.pageFooter.resendIn')}
            <CountDown
              targetDate={verifyEmail.resendAvailableAt}
              className="w-[35px]"
            />
          </span>
        ) : (
          <Button
            type="button"
            variant="link"
            size="link"
            className="text-sm"
            onClick={verifyEmail.onResend}
            disabled={verifyEmail.isResending}
            loading={verifyEmail.isResending}
          >
            {t('verifyEmail.pageFooter.resendButton')}
          </Button>
        )}
      </div>
    </div>
  );
}
