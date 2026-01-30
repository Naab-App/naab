import { ArrowSquareOutIcon, ArrowCounterClockwiseIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from '@tanstack/react-router';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/ui/avatar';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail';

interface PermissionHeaderProps {
  staffDetail: UseStaffDetailHook;
}

export function PermissionHeader(props: PermissionHeaderProps) {
  const { t } = useTranslation();
  const staffDetail = props.staffDetail;
  const selectedMember = staffDetail.selectedMember;

  if (!selectedMember) {
    return (
      <div className="p-6 border-b border-border-default">
        <p className="text-text-tertiary text-sm">
          {t('staffPermissions.selectMember')}
        </p>
      </div>
    );
  }

  const isOwner = selectedMember.role === 'owner';

  return (
    <div className="flex items-center justify-between gap-4 p-6 border-b border-border-default">
      <div className="flex items-center gap-4 min-w-0">
        <UserAvatar
          name={selectedMember.name}
          imageUrl={selectedMember.image}
          size="xl"
        />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="text-lg font-semibold text-text-primary truncate">
              {selectedMember.name}
            </h2>
            <Badge variant="outline">
              {t(`staff.roles.${selectedMember.role}`)}
            </Badge>
            {selectedMember.isDentist && selectedMember.role !== 'dentist' && (
              <Badge variant="secondary">
                {t('staff.roles.dentist')}
              </Badge>
            )}
            {staffDetail.hasCustomPermissions && (
              <Badge variant="default" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                {t('staffPermissions.customPermissions')}
              </Badge>
            )}
          </div>
          <p className="text-sm text-text-secondary mt-0.5 truncate">
            {selectedMember.email}
          </p>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {staffDetail.hasCustomPermissions && !isOwner && (
          <Button
            variant="outline"
            size="sm"
            onClick={staffDetail.handleResetPermissions}
            disabled={staffDetail.isResetting}
            className="text-text-state-error hover:text-text-state-error hover:bg-background-state-error/10 border-border-state-error/30"
          >
            <ArrowCounterClockwiseIcon className="size-4" />
            {t('staffPermissions.restoreDefaults')}
          </Button>
        )}
        <Button variant="outline" size="sm" asChild>
          <Link to="/staff" search={{ memberId: selectedMember.id }}>
            <ArrowSquareOutIcon className="size-4" />
            {t('staffPermissions.viewProfile')}
          </Link>
        </Button>
      </div>
    </div>
  );
}
