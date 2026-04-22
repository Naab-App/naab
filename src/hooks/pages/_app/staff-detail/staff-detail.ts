import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ConvexDentistDto,
  ConvexGroupedPermissionsResponse,
  ConvexMemberPermissionsResponse,
  ConvexPermissionGroup,
  ConvexPermissionItem
} from '@/lib/convex/api';
import { useNavigate } from '@tanstack/react-router';
import { useMutation } from 'convex/react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { api as convexApi } from '@/lib/convex/api';

function areStringSetsEqual(a: Set<string>, b: Set<string>) {
  if (a === b) return true;
  if (a.size !== b.size) return false;

  for (const value of a) {
    if (!b.has(value)) return false;
  }

  return true;
}

const PERMISSION_DEPENDENCY_ORDER = [
  'read',
  'create',
  'update',
  'delete',
  'manage'
] as const;

const MERGED_RESOURCE_KEY = 'staff_roles';
const RESOURCES_TO_MERGE = new Set(['staff', 'roles']);

function getDependencyResourceKey(resource: string) {
  if (RESOURCES_TO_MERGE.has(resource)) {
    return MERGED_RESOURCE_KEY;
  }

  return resource;
}

function mergeStaffAndRolesForDisplay(
  groups: ConvexPermissionGroup[]
): ConvexPermissionGroup[] {
  const mergedPermissions = groups
    .filter((group) => RESOURCES_TO_MERGE.has(group.resource))
    .flatMap((group) => group.permissions);

  const displayGroups = groups.filter(
    (group) => !RESOURCES_TO_MERGE.has(group.resource)
  );

  if (mergedPermissions.length === 0) {
    return displayGroups;
  }

  const permissionsByAction = new Map<string, ConvexPermissionItem>();

  for (const permission of mergedPermissions) {
    const existingPermission = permissionsByAction.get(permission.action);
    const shouldReplaceExisting =
      !existingPermission ||
      (existingPermission.resource === 'staff' &&
        permission.resource === 'roles');

    if (shouldReplaceExisting) {
      permissionsByAction.set(permission.action, permission);
    }
  }

  displayGroups.push({
    resource: MERGED_RESOURCE_KEY,
    permissions: [...permissionsByAction.values()]
  });

  return displayGroups;
}

function buildPermissionActionsMap(groups: ConvexPermissionGroup[]) {
  const permissionsByResource = new Map<string, Map<string, Set<string>>>();

  for (const group of groups) {
    const dependencyResource = getDependencyResourceKey(group.resource);
    const actionMap =
      permissionsByResource.get(dependencyResource) ??
      new Map<string, Set<string>>();

    for (const permission of group.permissions) {
      const actionPermissions =
        actionMap.get(permission.action) ?? new Set<string>();
      actionPermissions.add(permission.name);
      actionMap.set(permission.action, actionPermissions);
    }

    permissionsByResource.set(dependencyResource, actionMap);
  }

  return permissionsByResource;
}

function setActionPermissions(
  permissions: Set<string>,
  actionPermissions: Set<string> | undefined,
  enabled: boolean
) {
  if (!actionPermissions) {
    return;
  }

  for (const actionPermission of actionPermissions) {
    if (enabled) {
      permissions.add(actionPermission);
    } else {
      permissions.delete(actionPermission);
    }
  }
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

interface UseStaffDetailOptions {
  clinicId: string | null;
  memberId: string;
  membersData: UseMembersData[];
  dentistsData: { data: ConvexDentistDto[] } | null;
  groupedPermissions: ConvexGroupedPermissionsResponse | null;
  memberPermissions: ConvexMemberPermissionsResponse | null;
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

export function useStaffDetail(options: UseStaffDetailOptions) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = options;
  const canEditPermissions = true;
  const [pendingPermissions, setPendingPermissions] =
    useState<Set<string> | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const setMemberPermissions = useMutation(convexApi.memberPermissions.setMember);

  const dentistUserIdSet = useMemo(() => {
    const dentistsArray = Array.isArray(options.dentistsData?.data)
      ? options.dentistsData.data
      : [];

    return new Set(dentistsArray.map((dentist) => dentist.userId));
  }, [options.dentistsData]);

  const allMembers: StaffMemberForList[] = useMemo(() => {
    return options.membersData.map((member) => ({
      id: member.id,
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      image: member.user.image,
      role: member.role,
      isDentist: dentistUserIdSet.has(member.userId)
    }));
  }, [options.membersData, dentistUserIdSet]);

  const filteredMembers = useMemo(() => {
    const needle = searchQuery.trim().toLowerCase();

    return allMembers.filter((member) => {
      if (member.role === 'owner') {
        return false;
      }
      if (!needle) {
        return true;
      }

      return (
        member.name.toLowerCase().includes(needle) ||
        member.email.toLowerCase().includes(needle)
      );
    });
  }, [allMembers, searchQuery]);

  const selectedMemberId = options.memberId;

  const selectedMember = useMemo(() => {
    return allMembers.find((m) => m.id === selectedMemberId) ?? null;
  }, [allMembers, selectedMemberId]);

  const rawPermissionGroups: ConvexPermissionGroup[] = useMemo(() => {
    return options.groupedPermissions?.groups ?? [];
  }, [options.groupedPermissions]);

  const permissionGroups: ConvexPermissionGroup[] = useMemo(() => {
    return mergeStaffAndRolesForDisplay(rawPermissionGroups);
  }, [rawPermissionGroups]);

  const permissionActionsMap = useMemo(() => {
    return buildPermissionActionsMap(rawPermissionGroups);
  }, [rawPermissionGroups]);

  const serverPermissions = useMemo(() => {
    const perms = options.memberPermissions?.permissions ?? [];

    return new Set(perms);
  }, [options.memberPermissions]);

  const enabledPermissions = useMemo(() => {
    return pendingPermissions ?? serverPermissions;
  }, [pendingPermissions, serverPermissions]);

  const hasUnsavedChanges = useMemo(() => {
    if (!pendingPermissions) return false;

    return !areStringSetsEqual(pendingPermissions, serverPermissions);
  }, [pendingPermissions, serverPermissions]);

  const hasCustomPermissions =
    options.memberPermissions?.hasCustomPermissions ?? false;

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
      if (!canEditPermissions) return;
      const currentPermissions = pendingPermissions
        ? new Set(pendingPermissions)
        : new Set(serverPermissions);

      const [resource, action] = permissionName.split(':');
      const dependencyResource = resource
        ? getDependencyResourceKey(resource)
        : undefined;
      const actionMap = dependencyResource
        ? permissionActionsMap.get(dependencyResource)
        : undefined;
      const actionPermissions = actionMap?.get(action);

      if (!actionMap || !actionPermissions) {
        if (currentPermissions.has(permissionName)) {
          currentPermissions.delete(permissionName);
        } else {
          currentPermissions.add(permissionName);
        }
      } else {
        const isActionEnabled = currentPermissions.has(permissionName);
        const actionIndex = PERMISSION_DEPENDENCY_ORDER.findIndex(
          (orderedAction) => orderedAction === action
        );

        if (isActionEnabled) {
          if (actionIndex === -1) {
            setActionPermissions(currentPermissions, actionPermissions, false);
          } else {
            for (
              let index = actionIndex;
              index < PERMISSION_DEPENDENCY_ORDER.length;
              index++
            ) {
              setActionPermissions(
                currentPermissions,
                actionMap.get(PERMISSION_DEPENDENCY_ORDER[index]),
                false
              );
            }
          }
        } else {
          if (actionIndex === -1) {
            setActionPermissions(currentPermissions, actionPermissions, true);
          } else {
            for (let index = 0; index <= actionIndex; index++) {
              setActionPermissions(
                currentPermissions,
                actionMap.get(PERMISSION_DEPENDENCY_ORDER[index]),
                true
              );
            }
          }
        }
      }

      setPendingPermissions(
        areStringSetsEqual(currentPermissions, serverPermissions)
          ? null
          : currentPermissions
      );
    },
    [
      canEditPermissions,
      pendingPermissions,
      permissionActionsMap,
      serverPermissions
    ]
  );

  const handleSaveChanges = useCallback(() => {
    if (!canEditPermissions) return;
    if (!pendingPermissions || !options.clinicId) return;
    const clinicId = options.clinicId;

    void (async () => {
      try {
        setIsSaving(true);
        await setMemberPermissions({
          clinicId,
          memberId: selectedMemberId,
          permissionNames: [...pendingPermissions].sort()
        });
        toast.success(t('staffPermissions.permissionsUpdated'));
      } catch {
        toast.error(t('staffPermissions.permissionsUpdateError'));
      } finally {
        setIsSaving(false);
      }
    })();
  }, [
    canEditPermissions,
    options.clinicId,
    pendingPermissions,
    selectedMemberId,
    setMemberPermissions,
    t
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
    canEditPermissions,
    isLoading: options.isLoading,
    isSaving
  };
}
