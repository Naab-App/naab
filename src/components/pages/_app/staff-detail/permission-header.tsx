import {
  ArrowCounterClockwiseIcon,
  FloppyDiskIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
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
            <TruncateText
              as="h2"
              className="text-lg font-semibold text-text-primary"
            >
              {selectedMember.name}
            </TruncateText>
            <Badge variant="outline" className="hidden md:inline-flex">
              {t(`staff.roles.${selectedMember.role}`)}
            </Badge>
            {selectedMember.isDentist && selectedMember.role !== 'dentist' && (
              <Badge variant="secondary" className="hidden md:inline-flex">
                {t('staff.roles.dentist')}
              </Badge>
            )}
            {staffDetail.hasCustomPermissions && (
              <Badge
                variant="default"
                className="hidden md:inline-flex bg-amber-500/10 text-amber-600 border-amber-500/20"
              >
                {t('staffPermissions.customPermissions')}
              </Badge>
            )}
          </div>
          <TruncateText as="p" className="text-sm text-text-secondary mt-0.5">
            {selectedMember.email}
          </TruncateText>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {staffDetail.hasUnsavedChanges && !isOwner && (
          <Button
            variant="ghost"
            size="lgp"
            onClick={staffDetail.handleDiscardChanges}
            disabled={staffDetail.isSaving}
            className="md:px-4"
          >
            <ArrowCounterClockwiseIcon className="size-4 md:hidden" />
            <span className="hidden md:inline">
              {t('staffPermissions.discardChanges')}
            </span>
          </Button>
        )}
        {!isOwner && (
          <Button
            variant="primary"
            size="lgp"
            onClick={staffDetail.handleSaveChanges}
            disabled={!staffDetail.hasUnsavedChanges || staffDetail.isSaving}
            className="md:px-4"
          >
            <FloppyDiskIcon className="size-4 md:hidden" />
            <span className="hidden md:inline">
              {t('staffPermissions.saveChanges')}
            </span>
          </Button>
        )}
      </div>
    </div>
  );
}
