import { SealCheckIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Badge } from '@/components/ui/badge';

interface InvitationBannerProps {
  invitationId?: string;
  organizationName?: string;
  email?: string;
  isLoading?: boolean;
}

export function InvitationBanner(props: InvitationBannerProps) {
  const { t } = useTranslation();
  if (!props.invitationId) {
    return null;
  }
  if (props.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-y-2 py-4">
        <LoadingSpinner size="sm" />
      </div>
    );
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
      {props.organizationName ? (
        <p className="text-center text-sm text-text-secondary">
          {t('invitationBanner.invitedTo', {
            organizationName: props.organizationName
          })}
        </p>
      ) : (
        <p className="text-center text-sm text-text-secondary">
          {t('invitationBanner.description')}
        </p>
      )}
    </div>
  );
}
