import {
  ArrowsClockwiseIcon,
  ClockIcon,
  EnvelopeSimpleIcon,
  XIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import type { DentistsHook } from '@/hooks/pages/_app/dentists';
import { formatDistanceToNow } from 'date-fns';
import { ar, enUS } from 'date-fns/locale';
import { useCallback } from 'react';

interface PendingInvitationsProps {
  dentists: DentistsHook;
}

interface InvitationItem {
  id: string;
  email: string;
  role: string;
  status: string;
  organizationId: string;
  expiresAt: string;
  createdAt: string;
}

interface InvitationRowProps {
  invitation: InvitationItem;
  onCancel: (id: string) => void;
  onResend: (invitation: { email: string; role: string; organizationId: string }) => void;
  isCancelling: boolean;
  isResending: boolean;
  locale: 'ar' | 'en';
}

function InvitationRow(props: InvitationRowProps) {
  const { t } = useTranslation();
  const { invitation } = props;
  const isDisabled = props.isCancelling || props.isResending;
  const dateLocale = props.locale === 'ar' ? ar : enUS;

  const expiresAt = new Date(invitation.expiresAt);
  const isExpired = expiresAt < new Date();
  const timeAgo = formatDistanceToNow(new Date(invitation.createdAt), {
    addSuffix: true,
    locale: dateLocale
  });

  const handleResend = useCallback(() => {
    props.onResend({
      email: invitation.email,
      role: invitation.role,
      organizationId: invitation.organizationId
    });
  }, [props, invitation]);

  return (
    <div className="flex items-center justify-between rounded-lg border border-border bg-background-surface/50 px-4 py-3">
      <div className="flex items-center gap-x-3">
        <div className="flex size-9 items-center justify-center rounded-full bg-warning/10">
          <EnvelopeSimpleIcon className="size-4 text-warning" weight="duotone" />
        </div>
        <div className="flex flex-col gap-y-0.5">
          <span dir="ltr" className="text-sm font-medium text-text-primary">
            {invitation.email}
          </span>
          <div className="flex items-center gap-x-2 text-xs text-text-tertiary">
            <ClockIcon className="size-3" weight="regular" />
            <span>{timeAgo}</span>
            {isExpired && (
              <span className="text-destructive">
                ({t('dentists.pendingInvitations.expired')})
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-x-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={handleResend}
          disabled={isDisabled}
          prefixIcon={ArrowsClockwiseIcon}
          className="text-text-secondary hover:text-primary"
        >
          {props.isResending
            ? t('dentists.pendingInvitations.resending')
            : t('dentists.pendingInvitations.resend')}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => props.onCancel(invitation.id)}
          disabled={isDisabled}
          prefixIcon={XIcon}
          className="text-text-secondary hover:text-destructive"
        >
          {props.isCancelling
            ? t('dentists.pendingInvitations.cancelling')
            : t('dentists.pendingInvitations.cancel')}
        </Button>
      </div>
    </div>
  );
}

export function PendingInvitations(props: PendingInvitationsProps) {
  const { t, i18n } = useTranslation();
  const { dentists } = props;
  const locale = i18n.language as 'ar' | 'en';

  if (
    dentists.isLoadingInvitations ||
    dentists.pendingInvitations.length === 0
  ) {
    return null;
  }

  return (
    <div className="mb-6 flex flex-col gap-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-text-primary">
          {t('dentists.pendingInvitations.title')}
        </h3>
        <span className="text-xs text-text-tertiary">
          {t('dentists.pendingInvitations.count', {
            count: dentists.pendingInvitations.length
          })}
        </span>
      </div>
      <div className="flex flex-col gap-y-2">
        {dentists.pendingInvitations.map((invitation) => (
          <InvitationRow
            key={invitation.id}
            invitation={invitation as InvitationItem}
            onCancel={dentists.handleCancelInvitation}
            onResend={dentists.handleResendInvitation}
            isCancelling={dentists.cancellingId === invitation.id}
            isResending={dentists.resendingId === (invitation as InvitationItem).email}
            locale={locale}
          />
        ))}
      </div>
    </div>
  );
}
