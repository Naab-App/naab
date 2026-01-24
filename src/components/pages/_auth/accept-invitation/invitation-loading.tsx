import { SpinnerGapIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

export function InvitationLoading() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center text-center gap-y-6">
      <div className="flex size-16 items-center justify-center rounded-full bg-primary/10">
        <SpinnerGapIcon
          className="size-8 text-primary animate-spin"
          weight="bold"
        />
      </div>
      <div className="flex flex-col gap-y-2">
        <h1 className="text-xl font-semibold text-text-primary">
          {t('acceptInvitation.loading.title')}
        </h1>
        <p className="text-sm text-text-secondary">
          {t('acceptInvitation.loading.description')}
        </p>
      </div>
    </div>
  );
}
