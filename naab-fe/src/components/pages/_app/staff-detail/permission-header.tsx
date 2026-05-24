import {
  ArrowCounterClockwiseIcon,
  FloppyDiskIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { UseStaffDetailHook } from '@/hooks/pages/_app/staff-detail/staff-detail';

interface PermissionHeaderProps {
  staffDetail: UseStaffDetailHook;
}

export function PermissionHeader(props: PermissionHeaderProps) {
  const { t } = useTranslation();
  const selectedMember = props.staffDetail.selectedMember;

  if (!selectedMember) {
    if (props.staffDetail.isLoading) {
      return (
        <div className="flex items-center gap-4 border-b border-border-default px-3 py-4 md:px-6">
          <Skeleton className="size-12 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-5 w-44 max-w-full" />
            <Skeleton className="h-4 w-64 max-w-full" />
          </div>
        </div>
      );
    }

    return (
      <div className="border-b border-border-default px-3 py-4 md:px-6">
        <p className="text-text-tertiary text-sm">
          {t('staffPermissions.selectMember')}
        </p>
      </div>
    );
  }

  return (
    <div className="flex items-center justify-between gap-4 border-b border-border-default px-3 py-4 md:px-6">
      <div className="flex items-center gap-4 min-w-0">
        <UserAvatar
          name={selectedMember.name}
          imageUrl={selectedMember.image}
          color={selectedMember.color}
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
          </div>
          <TruncateText as="p" className="text-sm text-text-secondary mt-0.5">
            {selectedMember.email}
          </TruncateText>
        </div>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {props.staffDetail.hasUnsavedChanges &&
          !props.staffDetail.selectedMemberIsOwner &&
          props.staffDetail.canEditPermissions && (
            <Button
              variant="ghost"
              size="lgTall"
              onClick={props.staffDetail.handleDiscardChanges}
              disabled={props.staffDetail.isSaving}
              className="md:px-4"
            >
              <ArrowCounterClockwiseIcon className="size-4 md:hidden" />
              <span className="hidden md:inline">
                {t('staffPermissions.discardChanges')}
              </span>
            </Button>
          )}
        {!props.staffDetail.selectedMemberIsOwner &&
          props.staffDetail.canEditPermissions && (
            <Button
              variant="primary"
              size="lgTall"
              onClick={props.staffDetail.handleSaveChanges}
              disabled={
                !props.staffDetail.hasUnsavedChanges || props.staffDetail.isSaving
              }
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
