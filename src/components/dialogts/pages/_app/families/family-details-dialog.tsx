import {
  CrownIcon,
  SpinnerGapIcon,
  TrashIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { api } from '@/api';
import type { FamilyMember } from '@/api/families/types';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Button } from '@/components/ui/button';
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
        <h3 className="text-sm font-medium text-text-primary shrink-0">
          {t('families.dialog.members')}
        </h3>

        {familyQuery.isLoading ? (
          <div className="flex items-center justify-center py-8">
            <SpinnerGapIcon
              size={24}
              className="animate-spin text-text-tertiary"
            />
          </div>
        ) : members.length === 0 ? (
          <p className="text-sm text-text-tertiary py-4 text-center">
            {t('families.dialog.noMembers')}
          </p>
        ) : (
          <div className="flex flex-col gap-1 overflow-y-auto min-h-0">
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
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border-subtle px-3 py-2.5 bg-background-surface">
      <div className="flex items-center gap-2.5 min-w-0">
        <span className="text-sm font-medium text-text-primary truncate">
          {props.member.fullName}
        </span>
        {props.member.isHead && (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 shrink-0">
            <CrownIcon size={12} weight="fill" />
            {t('families.dialog.head')}
          </span>
        )}
      </div>

      {props.canUpdate && (
        <div className="flex items-center gap-1 shrink-0">
          {!props.member.isHead && (
            <Button
              variant="ghost"
              size="sm"
              disabled={props.isUpdating}
              onClick={props.onSetAsHead}
              className="h-7 px-2 text-xs"
            >
              <CrownIcon size={14} className="me-1" />
              {t('families.action.setAsHead')}
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            disabled={props.isUpdating}
            onClick={props.onRemove}
            className="h-7 w-7 p-0 text-text-danger hover:text-text-danger hover:bg-background-danger-subtle"
          >
            <TrashIcon size={14} />
            <span className="sr-only">
              {t('families.dialog.removeMember')}
            </span>
          </Button>
        </div>
      )}
    </div>
  );
}
