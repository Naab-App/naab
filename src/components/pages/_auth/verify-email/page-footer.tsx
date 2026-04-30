import { useTranslation } from 'react-i18next';
import { CountDown } from '@/components/common/count-down';
import { Button } from '@/components/ui/button';
import type { VerifyEmailHook } from '@/hooks/pages/_auth/verify-email';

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
        layout="full"
        weight="medium"
        disabled={!verifyEmail.isOtpComplete || verifyEmail.isVerifying}
        loading={verifyEmail.isVerifying}
      >
        {t('verifyEmail.pageFooter.verifyButton')}
      </Button>
      <div className="flex h-6 items-center justify-center text-sm leading-6 text-text-tertiary">
        {!verifyEmail.hasEmail ? (
          <span>{t('verifyEmail.pageFooter.resendUnavailable')}</span>
        ) : verifyEmail.isResendCooldownActive &&
          verifyEmail.resendAvailableAt ? (
          <span className="flex h-6 items-center gap-x-2 whitespace-nowrap">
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
            size="linkSm"
            className="h-6 min-h-6 max-h-6 p-0 text-sm leading-6 font-medium opacity-80 transition-opacity hover:opacity-100 focus-visible:opacity-100 hover:no-underline focus-visible:no-underline"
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
