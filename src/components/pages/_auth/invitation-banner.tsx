import { SealCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Badge } from '@/components/ui/badge';

interface InvitationBannerProps {
  invitationId?: string;
}

export function InvitationBanner(props: InvitationBannerProps) {
  const { t } = useTranslation();
  if (!props.invitationId) {
    return null;
  }
  return (
    <div className="flex flex-col items-center gap-y-2">
      <Badge
        variant="outline"
        className="border-primary/20 bg-primary/5 text-text-primary"
        icon={<SealCheckIcon className="text-primary" weight="duotone" />}
      >
        {t('invitationBanner.title')}
      </Badge>
      <p className="text-center text-sm text-text-secondary">
        {t('invitationBanner.description')}
      </p>
    </div>
  );
}

