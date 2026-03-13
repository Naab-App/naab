import { WarningCircleIcon } from '@phosphor-icons/react';
import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface InvitationErrorProps {
  onRetry: () => void;
}

export function InvitationError(props: InvitationErrorProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const handleGoHome = () => {
    router.navigate({ to: '/', replace: true });
  };

  return (
    <div className="flex flex-col items-center text-center gap-y-6">
      <div className="flex size-16 items-center justify-center rounded-full bg-destructive/10">
        <WarningCircleIcon
          className="size-8 text-destructive"
          weight="duotone"
        />
      </div>
      <div className="flex flex-col gap-y-2">
        <h1 className="text-2xl font-semibold text-text-primary">
          {t('acceptInvitation.error.title')}
        </h1>
        <p className="text-sm text-text-secondary">
          {t('acceptInvitation.error.description')}
        </p>
      </div>
      <div className="flex w-full gap-x-3">
        <Button variant="outline" layout="grow" onClick={handleGoHome}>
          {t('acceptInvitation.error.goHome')}
        </Button>
        <Button variant="primary" layout="grow" onClick={props.onRetry}>
          {t('acceptInvitation.error.retry')}
        </Button>
      </div>
    </div>
  );
}
