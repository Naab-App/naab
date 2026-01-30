import { useCallback, useMemo, useState } from 'react';

import type { DentistListResponse } from '@/api/dentists';
import type {
  GroupedPermissionsResponse,
  MemberPermissionsResponse,
  PermissionGroup
} from '@/api/permissions';
import { permissions } from '@/api/permissions';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';

interface UseMembersData {
  id: string;
  userId: string;
  role: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    image: string | null;
  };
}

interface UseInvitationsData {
  id: string;
  email: string;
  role: string;
  status: string;
  expiresAt: string;
  organizationId: string;
  inviterId: string;
}

interface UseStaffDetailParams {
  memberId: string;
  membersData: UseMembersData[];
  invitationsData: UseInvitationsData[];
  dentistsData: DentistListResponse | null;
  groupedPermissions: GroupedPermissionsResponse | null;
  memberPermissions: MemberPermissionsResponse | null;
  isLoading: boolean;
}

export interface StaffMemberForList {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  isDentist: boolean;
}

export type UseStaffDetailHook = ReturnType<typeof useStaffDetail>;

export function useStaffDetail(params: UseStaffDetailParams) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');

  const setMemberPermissionsMutation = permissions.useSetMemberPermissions({
    onSuccess: () => {
      toast.success(t('staffPermissions.permissionsUpdated'));
    },
    onError: () => {
      toast.error(t('staffPermissions.permissionsUpdateError'));
    }
  });

  const resetMemberPermissionsMutation = permissions.useResetMemberPermissions({
    onSuccess: () => {
      toast.success(t('staffPermissions.permissionsReset'));
    },
    onError: () => {
      toast.error(t('staffPermissions.permissionsResetError'));
    }
  });

  const dentistUserIdSet = useMemo(() => {
    const dentistsArray = Array.isArray(params.dentistsData?.data)
      ? params.dentistsData.data
      : [];
    return new Set(dentistsArray.map((dentist) => dentist.userId));
  }, [params.dentistsData]);

  const allMembers: StaffMemberForList[] = useMemo(() => {
    return params.membersData.map((member) => ({
      id: member.id,
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      image: member.user.image,
      role: member.role,
      isDentist: dentistUserIdSet.has(member.userId)
    }));
  }, [params.membersData, dentistUserIdSet]);

  const filteredMembers = useMemo(() => {
    if (!searchQuery.trim()) {
      return allMembers;
    }
    const query = searchQuery.toLowerCase();
    return allMembers.filter(
      (member) =>
        member.name.toLowerCase().includes(query) ||
        member.email.toLowerCase().includes(query)
    );
  }, [allMembers, searchQuery]);

  const selectedMemberId = params.memberId;

  const selectedMember = useMemo(() => {
    return allMembers.find((m) => m.id === selectedMemberId) ?? null;
  }, [allMembers, selectedMemberId]);

  const permissionGroups: PermissionGroup[] = useMemo(() => {
    return params.groupedPermissions?.groups ?? [];
  }, [params.groupedPermissions]);

  const enabledPermissions = useMemo(() => {
    const perms = params.memberPermissions?.permissions ?? [];
    return new Set(perms);
  }, [params.memberPermissions]);

  const hasCustomPermissions = params.memberPermissions?.hasCustomPermissions ?? false;

  const selectMember = useCallback(
    (memberId: string) => {
      navigate({
        to: '/staff_/$memberId',
        params: { memberId }
      });
    },
    [navigate]
  );

  const handleTogglePermission = useCallback(
    (permissionId: string, permissionName: string) => {
      if (!params.memberPermissions || !params.groupedPermissions) return;

      const currentPermissions = new Set(params.memberPermissions.permissions);
      const allPermissions = params.groupedPermissions.groups.flatMap((g) => g.permissions);

      let newPermissionNames: string[];
      if (currentPermissions.has(permissionName)) {
        currentPermissions.delete(permissionName);
        newPermissionNames = Array.from(currentPermissions);
      } else {
        currentPermissions.add(permissionName);
        newPermissionNames = Array.from(currentPermissions);
      }

      const newPermissionIds = allPermissions
        .filter((p) => newPermissionNames.includes(p.name))
        .map((p) => p.id);

      setMemberPermissionsMutation.mutate({
        memberId: selectedMemberId,
        body: { permissionIds: newPermissionIds }
      });
    },
    [
      params.memberPermissions,
      params.groupedPermissions,
      selectedMemberId,
      setMemberPermissionsMutation
    ]
  );

  const handleResetPermissions = useCallback(() => {
    resetMemberPermissionsMutation.mutate(selectedMemberId);
  }, [selectedMemberId, resetMemberPermissionsMutation]);

  return {
    searchQuery,
    setSearchQuery,
    allMembers,
    filteredMembers,
    selectedMemberId,
    selectedMember,
    selectMember,
    permissionGroups,
    enabledPermissions,
    hasCustomPermissions,
    handleTogglePermission,
    handleResetPermissions,
    isLoading: params.isLoading,
    isSaving: setMemberPermissionsMutation.isPending,
    isResetting: resetMemberPermissionsMutation.isPending
  };
}
