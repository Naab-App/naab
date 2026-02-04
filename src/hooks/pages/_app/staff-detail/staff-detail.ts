import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { api } from '@/api';
import type { DentistListResponse } from '@/api/dentists';
import type {
  GroupedPermissionsResponse,
  MemberPermissionsResponse,
  PermissionGroup
} from '@/api/permissions/types';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

function areStringSetsEqual(a: Set<string>, b: Set<string>) {
  if (a === b) return true;
  if (a.size !== b.size) return false;

  for (const value of a) {
    if (!b.has(value)) return false;
  }

  return true;
}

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
  searchQuery: string;
  setSearchQuery: (query: string) => void;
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
  const { searchQuery, setSearchQuery } = params;
  const [pendingPermissions, setPendingPermissions] =
    useState<Set<string> | null>(null);
  const lastSavedPermissionsRef = useRef<Set<string> | null>(null);

  const setMemberPermissionsMutation =
    api.permissions.hooks.useSetMemberPermissions({
      onSuccess: () => {
        const lastSavedPermissions = lastSavedPermissionsRef.current;
        lastSavedPermissionsRef.current = null;
        if (lastSavedPermissions) {
          setPendingPermissions((currentPermissions) => {
            if (!currentPermissions) return currentPermissions;
            return areStringSetsEqual(currentPermissions, lastSavedPermissions)
              ? null
              : currentPermissions;
          });
        }
        toast.success(t('staffPermissions.permissionsUpdated'));
      },
      onError: () => {
        toast.error(t('staffPermissions.permissionsUpdateError'));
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

  const filteredMembers = allMembers.filter(
    (member) => member.role !== 'owner'
  );

  const selectedMemberId = params.memberId;

  const selectedMember = useMemo(() => {
    return allMembers.find((m) => m.id === selectedMemberId) ?? null;
  }, [allMembers, selectedMemberId]);

  const permissionGroups: PermissionGroup[] = useMemo(() => {
    return params.groupedPermissions?.groups ?? [];
  }, [params.groupedPermissions]);

  const serverPermissions = useMemo(() => {
    const perms = params.memberPermissions?.permissions ?? [];
    return new Set(perms);
  }, [params.memberPermissions]);

  const enabledPermissions = useMemo(() => {
    return pendingPermissions ?? serverPermissions;
  }, [pendingPermissions, serverPermissions]);

  const hasUnsavedChanges = useMemo(() => {
    if (!pendingPermissions) return false;
    return !areStringSetsEqual(pendingPermissions, serverPermissions);
  }, [pendingPermissions, serverPermissions]);

  const hasCustomPermissions =
    params.memberPermissions?.hasCustomPermissions ?? false;

  useEffect(() => {
    setPendingPermissions(null);
  }, [selectedMemberId]);

  useEffect(() => {
    if (!pendingPermissions) return;
    if (areStringSetsEqual(pendingPermissions, serverPermissions)) {
      setPendingPermissions(null);
    }
  }, [pendingPermissions, serverPermissions]);

  const selectMember = useCallback(
    (memberId: string) => {
      navigate({
        to: '/staff/$memberId',
        params: { memberId }
      });
    },
    [navigate]
  );

  const handleTogglePermission = useCallback(
    (_permissionId: string, permissionName: string) => {
      const currentPermissions = pendingPermissions
        ? new Set(pendingPermissions)
        : new Set(serverPermissions);

      if (currentPermissions.has(permissionName)) {
        currentPermissions.delete(permissionName);
      } else {
        currentPermissions.add(permissionName);
      }

      setPendingPermissions(
        areStringSetsEqual(currentPermissions, serverPermissions)
          ? null
          : currentPermissions
      );
    },
    [pendingPermissions, serverPermissions]
  );

  const handleSaveChanges = useCallback(() => {
    if (!pendingPermissions || !params.groupedPermissions) return;

    const allPermissions = params.groupedPermissions.groups.flatMap(
      (g) => g.permissions
    );
    const permissionIds = allPermissions
      .filter((p) => pendingPermissions.has(p.name))
      .map((p) => p.id);

    lastSavedPermissionsRef.current = new Set(pendingPermissions);
    setMemberPermissionsMutation.mutate({
      memberId: selectedMemberId,
      body: { permissionIds }
    });
  }, [
    pendingPermissions,
    params.groupedPermissions,
    selectedMemberId,
    setMemberPermissionsMutation
  ]);

  const handleDiscardChanges = useCallback(() => {
    setPendingPermissions(null);
  }, []);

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
    hasUnsavedChanges,
    handleTogglePermission,
    handleSaveChanges,
    handleDiscardChanges,
    isLoading: params.isLoading,
    isSaving: setMemberPermissionsMutation.isPending
  };
}
