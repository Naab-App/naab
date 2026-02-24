import {
  CrownIcon,
  SpinnerGapIcon,
  TrashIcon,
  UserCircleIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { api } from '@/api';
import type { FamilyMember } from '@/api/families/types';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Badge } from '@/components/ui/badge';
import { IconButton } from '@/components/ui/icon-button';
import { UserAvatar } from '@/components/ui/avatar';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { handleApiError } from '@/utils/common/handle-api-error';

interface FamilyDetailsDialogProps {
  isOpen: boolean;
  familyId: string | null;
  onClose: () => void;
}

export function FamilyDetailsDialog(props: FamilyDetailsDialogProps) {
  const { t } = useTranslation();
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission(PERMISSIONS.FAMILIES_UPDATE);

  const familyQuery = api.families.hooks.useGetFamily(props.familyId ?? '', {
    enabled: !!props.familyId && props.isOpen
  });

  const manageMembersMutation = api.families.hooks.useManageFamilyMembers();

  const family = familyQuery.data;
  const members = family?.members ?? [];

  const handleRemoveMember = (memberId: string) => {
    if (!family || !props.familyId) return;

    const updatedMemberIds = members
      .filter((m) => m.id !== memberId)
      .map((m) => m.id);

    const newHeadPatientId =
      family.headPatientId === memberId ? null : family.headPatientId;

    manageMembersMutation.mutate(
      {
        familyId: props.familyId,
        body: {
          memberPatientIds: updatedMemberIds,
          headPatientId: newHeadPatientId
        }
      },
      {
        onSuccess: () => toast.success(t('families.toast.memberRemoved')),
        onError: (error) => handleApiError(error)
      }
    );
  };

  const handleSetAsHead = (memberId: string) => {
    if (!family || !props.familyId) return;

    manageMembersMutation.mutate(
      {
        familyId: props.familyId,
        body: {
          memberPatientIds: members.map((m) => m.id),
          headPatientId: memberId
        }
      },
      {
        onSuccess: () => toast.success(t('families.toast.headSet')),
        onError: (error) => handleApiError(error)
      }
    );
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={() => props.onClose()}
      title={family?.name ?? t('families.dialog.detailsTitle')}
      icon={UsersFourIcon}
      isLoading={manageMembersMutation.isPending}
      hideFooter
      maxWidth="md:max-w-[540px]"
    >
      <div className="px-6 pb-6 flex flex-col gap-4 max-h-[60vh] overflow-hidden">
        <div className="flex items-center justify-between shrink-0">
          <h3 className="text-sm font-medium text-text-primary">
            {t('families.dialog.members')}
          </h3>
          {members.length > 0 && (
            <Badge variant="secondary" className="tabular-nums">
              {members.length}
            </Badge>
          )}
        </div>

        {familyQuery.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <SpinnerGapIcon
              size={24}
              className="animate-spin text-text-tertiary"
            />
          </div>
        ) : members.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 py-8">
            <div className="flex size-12 items-center justify-center rounded-full bg-muted">
              <UserCircleIcon className="size-6 text-text-tertiary" weight="duotone" />
            </div>
            <p className="text-sm text-text-tertiary">
              {t('families.dialog.noMembers')}
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5 overflow-y-auto min-h-0">
            {members.map((member) => (
              <MemberRow
                key={member.id}
                member={member}
                canUpdate={canUpdate}
                isUpdating={manageMembersMutation.isPending}
                onRemove={() => handleRemoveMember(member.id)}
                onSetAsHead={() => handleSetAsHead(member.id)}
              />
            ))}
          </div>
        )}
      </div>
    </DialogWrapper>
  );
}

interface MemberRowProps {
  member: FamilyMember;
  canUpdate: boolean;
  isUpdating: boolean;
  onRemove: () => void;
  onSetAsHead: () => void;
}

function MemberRow(props: MemberRowProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-border px-3.5 py-3 bg-background-surface/50 transition-colors hover:bg-background-elevated/50">
      <div className="flex items-center gap-3 min-w-0">
        <UserAvatar
          name={props.member.fullName}
          size="sm"
          variant="soft"
        />
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-medium text-text-primary truncate">
            {props.member.fullName}
          </span>
        </div>
        {props.member.isHead && (
          <Badge
            variant="outline"
            className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400 shrink-0"
            icon={<CrownIcon weight="fill" className="text-amber-500" />}
          >
            {t('families.dialog.head')}
          </Badge>
        )}
      </div>

      {props.canUpdate && (
        <div className="flex items-center gap-1 shrink-0">
          {!props.member.isHead && (
            <IconButton
              variant="ghost"
              size="equal"
              icon={CrownIcon}
              iconProps={{ className: 'size-4', weight: 'regular' }}
              tooltip={t('families.action.setAsHead')}
              disabled={props.isUpdating}
              onClick={props.onSetAsHead}
              className="size-8 text-text-tertiary hover:text-amber-600"
            />
          )}
          <IconButton
            variant="ghost"
            size="equal"
            icon={TrashIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('families.dialog.removeMember')}
            disabled={props.isUpdating}
            onClick={props.onRemove}
            className="size-8 text-text-tertiary hover:text-destructive hover:bg-destructive/10"
          />
        </div>
      )}
    </div>
  );
}
