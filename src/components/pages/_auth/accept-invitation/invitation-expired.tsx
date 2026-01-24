import { ClockCountdownIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { GetClinicInvitationResponse } from '@/api/clinics/types';
import { useRouter } from '@tanstack/react-router';

interface InvitationExpiredProps {
  invitation: GetClinicInvitationResponse | null;
}

export function InvitationExpired(props: InvitationExpiredProps) {
  const { t } = useTranslation();
  const router = useRouter();

  const handleGoHome = () => {
    router.navigate({ to: '/', replace: true });
  };

  return (
    <div className="flex flex-col items-center text-center gap-y-6">
      <div className="flex size-16 items-center justify-center rounded-full bg-warning/10">
        <ClockCountdownIcon className="size-8 text-warning" weight="duotone" />
      </div>
      <div className="flex flex-col gap-y-2">
        <h1 className="text-2xl font-semibold text-text-primary">
          {t('acceptInvitation.expired.title')}
        </h1>
        <p className="text-sm text-text-secondary">
          {t('acceptInvitation.expired.description')}
        </p>
        {props.invitation?.organizationName && (
          <p className="text-sm text-text-tertiary">
            {t('acceptInvitation.expired.clinic', {
              clinic: props.invitation.organizationName
            })}
          </p>
        )}
      </div>
      <Button variant="outline" className="w-full" onClick={handleGoHome}>
        {t('acceptInvitation.expired.goHome')}
      </Button>
    </div>
  );
}
