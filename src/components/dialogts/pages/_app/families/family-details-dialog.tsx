import { useState } from 'react';
import { api } from '@/api';
import type { FamilyMember } from '@/api/families/types';
import { patientsKeys } from '@/api/patients/keys';
import {
  CrownIcon,
  MagnifyingGlassIcon,
  TrashIcon,
  UserCircleIcon,
  UsersFourIcon
} from '@phosphor-icons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { UserAvatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import { IconButton } from '@/components/ui/icon-button';
import { Input } from '@/components/ui/input';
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
  const queryClient = useQueryClient();
  const { hasPermission } = usePermissions();
  const canUpdate = hasPermission(PERMISSIONS.FAMILIES_UPDATE);
  const [search, setSearch] = useState('');

  const familyQuery = api.families.hooks.useGetFamily(props.familyId ?? '', {
    enabled: !!props.familyId && props.isOpen
  });

  const manageMembersMutation = api.families.hooks.useManageFamilyMembers({
    onSuccess: () => {
      toast.success(t('families.toast.memberUpdated'));
      queryClient.invalidateQueries({ queryKey: patientsKeys.lists() });
    },
    onError: (error) => handleApiError(error)
  });

  const family = familyQuery.data;
  const members = family?.members ?? [];

  const filteredMembers = search.trim()
    ? members.filter((m) =>
        m.fullName.toLowerCase().includes(search.trim().toLowerCase())
      )
    : members;

  const handleRemoveMember = (memberId: string) => {
    if (!family || !props.familyId) return;

    const updatedMemberIds = members
      .filter((m) => m.id !== memberId)
      .map((m) => m.id);

    const newHeadPatientId =
      family.headPatientId === memberId ? null : family.headPatientId;

    manageMembersMutation.mutate({
      familyId: props.familyId,
      body: {
        memberPatientIds: updatedMemberIds,
        headPatientId: newHeadPatientId
      }
    });
  };

  const handleSetAsHead = (memberId: string) => {
    if (!family || !props.familyId) return;

    manageMembersMutation.mutate({
      familyId: props.familyId,
      body: {
        memberPatientIds: members.map((m) => m.id),
        headPatientId: memberId
      }
    });
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      props.onClose();
      setSearch('');
    }
  };

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={handleOpenChange}
      title={family?.name ?? t('families.dialog.detailsTitle')}
      icon={UsersFourIcon}
      hideFooter
      maxWidth="sm:max-w-[500px]"
    >
      <div className="flex flex-col gap-4 px-6 pb-6">
        <div>
          <Input
            size="lg"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('families.dialog.searchMembersPlaceholder')}
            prefixIcon={
              <MagnifyingGlassIcon className="size-4.5" weight="regular" />
            }
          />
        </div>
        <div className="overflow-hidden">
          {familyQuery.isLoading ? (
            <div className="flex items-center justify-center py-8">
              <LoadingSpinner color="primary" size="xs" removePadding />
            </div>
          ) : filteredMembers.length === 0 ? (
            <div className="flex items-center justify-center py-8">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <UserCircleIcon className="size-5" weight="duotone" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {search
                      ? t('families.dialog.noMembersFound')
                      : t('families.dialog.noMembers')}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div
              className="max-h-64 overflow-y-auto overscroll-contain"
              onWheel={(e) => e.stopPropagation()}
            >
              {filteredMembers.map((member, index) => (
                <MemberRow
                  key={member.id}
                  member={member}
                  canUpdate={canUpdate}
                  isFirst={index === 0}
                  onRemove={() => handleRemoveMember(member.id)}
                  onSetAsHead={() => handleSetAsHead(member.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </DialogWrapper>
  );
}

interface MemberRowProps {
  member: FamilyMember;
  canUpdate: boolean;
  isFirst: boolean;
  onRemove: () => void;
  onSetAsHead: () => void;
}

function MemberRow(props: MemberRowProps) {
  const { t } = useTranslation();

  return (
    <div
      className={`flex w-full items-center gap-3 rounded-xl border border-border-default bg-background-base p-3 transition-colors hover:bg-background-surface ${!props.isFirst ? 'mt-3' : ''}`}
    >
      <UserAvatar
        name={props.member.fullName}
        size="md"
        variant="soft"
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="min-w-0 truncate text-sm font-medium text-text-primary">
          {props.member.fullName}
        </span>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {props.member.isHead && (
          <Badge
            variant="outline"
            className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-400 shrink-0"
            icon={<CrownIcon weight="fill" className="text-amber-500" />}
          >
            {t('families.dialog.head')}
          </Badge>
        )}
        {props.canUpdate && !props.member.isHead && (
          <IconButton
            variant="ghost"
            size="equal"
            icon={CrownIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('families.action.setAsHead')}
            onClick={props.onSetAsHead}
            className="size-8 text-text-tertiary hover:text-amber-600"
          />
        )}
        {props.canUpdate && (
          <IconButton
            variant="ghost"
            size="equal"
            icon={TrashIcon}
            iconProps={{ className: 'size-4', weight: 'regular' }}
            tooltip={t('families.dialog.removeMember')}
            onClick={props.onRemove}
            className="size-8 text-text-tertiary hover:text-destructive hover:bg-destructive/10"
          />
        )}
      </div>
    </div>
  );
}
