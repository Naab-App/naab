import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DentistListItem } from '@/lib/convex/data/dentists/types';
import type {
  StaffGroupedPermissionsResponse,
  StaffMemberPermissionsResponse,
  StaffPermissionGroup,
  StaffPermissionItem
} from '@/lib/convex/data/staff';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  DASHBOARD_INFORMATION_RESOURCES,
  DASHBOARD_INFORMATION_RESOURCE_KEY,
  MERGED_RESOURCE_KEY,
  PERMISSION_DEPENDENCY_ORDER,
  RESOURCES_TO_MERGE,
  STAFF_PERMISSION_UI_GROUPS,
  UI_PERMISSION_BACKEND_PERMISSION_NAMES
} from '@/constants/pages/_app/staff-detail';

function areStringSetsEqual(a: Set<string>, b: Set<string>) {
  if (a === b) return true;
  if (a.size !== b.size) return false;

  for (const value of a) {
    if (!b.has(value)) return false;
  }

  return true;
}

function getDependencyResourceKey(resource: string) {
  if (DASHBOARD_INFORMATION_RESOURCES.has(resource)) {
    return DASHBOARD_INFORMATION_RESOURCE_KEY;
  }

  if (RESOURCES_TO_MERGE.has(resource)) {
    return MERGED_RESOURCE_KEY;
  }

  return resource;
}

function mergeGroupsForDisplay(
  groups: StaffPermissionGroup[],
  resourcesToMerge: Set<string>,
  displayResource: string
): StaffPermissionGroup[] {
  const mergedPermissions = groups
    .filter((group) => resourcesToMerge.has(group.resource))
    .flatMap((group) => group.permissions);
  const displayGroups = groups.filter(
    (group) => !resourcesToMerge.has(group.resource)
  );

  if (mergedPermissions.length === 0) {
    return displayGroups;
  }

  displayGroups.push({
    resource: displayResource,
    permissions: mergedPermissions
  });

  return displayGroups;
}

function mergeStaffAndRolesForDisplay(
  groups: StaffPermissionGroup[]
): StaffPermissionGroup[] {
  const mergedPermissions = groups
    .filter((group) => RESOURCES_TO_MERGE.has(group.resource))
    .flatMap((group) => group.permissions);

  const displayGroups = groups.filter(
    (group) => !RESOURCES_TO_MERGE.has(group.resource)
  );

  if (mergedPermissions.length === 0) {
    return displayGroups;
  }

  const permissionsByAction = new Map<string, StaffPermissionItem>();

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

function getBackendPermissionNames(permissionName: string): readonly string[] {
  return (
    UI_PERMISSION_BACKEND_PERMISSION_NAMES[permissionName] ?? [permissionName]
  );
}

function buildAvailableBackendPermissionNames(
  groupedPermissions: StaffGroupedPermissionsResponse | null
) {
  const names = new Set<string>();

  for (const group of groupedPermissions?.groups ?? []) {
    for (const permission of group.permissions) {
      names.add(permission.name);
    }
  }

  return names;
}

function filterPermissionGroupsByAvailableBackendPermissions(
  groups: StaffPermissionGroup[],
  availableBackendPermissionNames: Set<string>
): StaffPermissionGroup[] {
  if (availableBackendPermissionNames.size === 0) {
    return [];
  }

  return groups
    .map((group) => ({
      ...group,
      permissions: group.permissions.filter((permission) =>
        getBackendPermissionNames(permission.name).every((permissionName) =>
          availableBackendPermissionNames.has(permissionName)
        )
      )
    }))
    .filter((group) => group.permissions.length > 0);
}

function buildPermissionActionsMap(groups: StaffPermissionGroup[]) {
  const permissionsByResource = new Map<string, Map<string, Set<string>>>();

  for (const group of groups) {
    const dependencyResource = getDependencyResourceKey(group.resource);
    const actionMap =
      permissionsByResource.get(dependencyResource) ??
      new Map<string, Set<string>>();

    for (const permission of group.permissions) {
      const actionPermissions =
        actionMap.get(permission.action) ?? new Set<string>();
      for (const backendPermissionName of getBackendPermissionNames(
        permission.name
      )) {
        actionPermissions.add(backendPermissionName);
      }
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

interface StaffDetailPropsHook {
  clinicId: string | null;
  memberId: string;
  membersData: UseMembersData[];
  dentistsData: { data: DentistListItem[] } | null;
  groupedPermissions: StaffGroupedPermissionsResponse | null;
  memberPermissions: StaffMemberPermissionsResponse | null;
  canEditPermissions: boolean;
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

export function useStaffDetail(props: StaffDetailPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = props;
  const [pendingPermissions, setPendingPermissions] =
    useState<Set<string> | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const setMemberPermissions = staffHooks.useSetStaffMemberPermissions();

  const dentistUserIdSet = useMemo(() => {
    const dentistsArray = Array.isArray(props.dentistsData?.data)
      ? props.dentistsData.data
      : [];

    return new Set<string>(
      dentistsArray.map((dentist) => String(dentist.userId))
    );
  }, [props.dentistsData]);

  const allMembers: StaffMemberForList[] = useMemo(() => {
    return props.membersData.map((member) => ({
      id: member.id,
      userId: member.userId,
      name: member.user.name,
      email: member.user.email,
      image: member.user.image,
      role: member.role,
      isDentist: dentistUserIdSet.has(member.userId)
    }));
  }, [props.membersData, dentistUserIdSet]);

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

  const selectedMemberId = props.memberId;

  const selectedMember = useMemo(() => {
    return allMembers.find((m) => m.id === selectedMemberId) ?? null;
  }, [allMembers, selectedMemberId]);

  const availableBackendPermissionNames = useMemo(() => {
    return buildAvailableBackendPermissionNames(props.groupedPermissions);
  }, [props.groupedPermissions]);

  const rawPermissionGroups: StaffPermissionGroup[] = useMemo(() => {
    return filterPermissionGroupsByAvailableBackendPermissions(
      STAFF_PERMISSION_UI_GROUPS,
      availableBackendPermissionNames
    );
  }, [availableBackendPermissionNames]);

  const permissionGroups: StaffPermissionGroup[] = useMemo(() => {
    return mergeStaffAndRolesForDisplay(
      mergeGroupsForDisplay(
        rawPermissionGroups,
        DASHBOARD_INFORMATION_RESOURCES,
        DASHBOARD_INFORMATION_RESOURCE_KEY
      )
    );
  }, [rawPermissionGroups]);

  const permissionActionsMap = useMemo(() => {
    return buildPermissionActionsMap(rawPermissionGroups);
  }, [rawPermissionGroups]);

  const serverPermissions = useMemo<Set<string>>(() => {
    const perms = props.memberPermissions?.permissions ?? [];

    return new Set(perms);
  }, [props.memberPermissions]);

  const rolePermissions = useMemo<Set<string>>(() => {
    const perms = props.memberPermissions?.rolePermissions ?? [];

    return new Set(perms);
  }, [props.memberPermissions]);

  const serverOverrideEffects = useMemo(() => {
    const effects = new Map<string, 'grant' | 'revoke'>();

    for (const override of props.memberPermissions?.overrides ?? []) {
      effects.set(override.permissionName, override.effect);
    }

    return effects;
  }, [props.memberPermissions]);

  const enabledPermissions = useMemo(() => {
    return pendingPermissions ?? serverPermissions;
  }, [pendingPermissions, serverPermissions]);

  const overrideEffects = useMemo(() => {
    if (!pendingPermissions) {
      return serverOverrideEffects;
    }

    const effects = new Map<string, 'grant' | 'revoke'>();
    const permissionNames = new Set([
      ...rolePermissions,
      ...pendingPermissions,
      ...serverPermissions,
      ...serverOverrideEffects.keys()
    ]);

    for (const permissionName of permissionNames) {
      const isRolePermission = rolePermissions.has(permissionName);
      const isEnabled = pendingPermissions.has(permissionName);

      if (isEnabled && !isRolePermission) {
        effects.set(permissionName, 'grant');
      } else if (!isEnabled && isRolePermission) {
        effects.set(permissionName, 'revoke');
      }
    }

    return effects;
  }, [
    pendingPermissions,
    rolePermissions,
    serverOverrideEffects,
    serverPermissions
  ]);

  const hasUnsavedChanges = useMemo(() => {
    if (!pendingPermissions) return false;

    return !areStringSetsEqual(pendingPermissions, serverPermissions);
  }, [pendingPermissions, serverPermissions]);

  const hasCustomPermissions = pendingPermissions
    ? overrideEffects.size > 0
    : (props.memberPermissions?.hasCustomPermissions ?? false);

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
      if (!props.canEditPermissions) return;

      const currentPermissions = pendingPermissions
        ? new Set(pendingPermissions)
        : new Set(serverPermissions);
      const backendPermissionNames = getBackendPermissionNames(permissionName);

      const [resource, action] = permissionName.split(':');
      const dependencyResource = resource
        ? getDependencyResourceKey(resource)
        : undefined;
      const actionMap = dependencyResource
        ? permissionActionsMap.get(dependencyResource)
        : undefined;
      const actionPermissions = actionMap?.get(action);

      if (!actionMap || !actionPermissions) {
        const isEnabled = backendPermissionNames.every((backendName) =>
          currentPermissions.has(backendName)
        );

        if (isEnabled) {
          for (const backendName of backendPermissionNames) {
            currentPermissions.delete(backendName);
          }
        } else {
          for (const backendName of backendPermissionNames) {
            currentPermissions.add(backendName);
          }
        }
      } else {
        const isActionEnabled = backendPermissionNames.every((backendName) =>
          currentPermissions.has(backendName)
        );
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
      pendingPermissions,
      permissionActionsMap,
      props.canEditPermissions,
      serverPermissions
    ]
  );

  const handleSaveChanges = useCallback(() => {
    if (!pendingPermissions || !props.clinicId || !props.canEditPermissions) {
      return;
    }

    void (async () => {
      try {
        setIsSaving(true);
        await setMemberPermissions.mutateAsync({
          memberId: selectedMemberId,
          body: { permissionNames: [...pendingPermissions].sort() }
        });
        toast.success(t('staffPermissions.permissionsUpdated'));
      } catch {
        toast.error(t('staffPermissions.permissionsUpdateError'));
      } finally {
        setIsSaving(false);
      }
    })();
  }, [
    props.clinicId,
    props.canEditPermissions,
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
    rolePermissions,
    overrideEffects,
    getBackendPermissionNames,
    hasCustomPermissions,
    hasUnsavedChanges,
    handleTogglePermission,
    handleSaveChanges,
    handleDiscardChanges,
    canEditPermissions: props.canEditPermissions,
    isLoading: props.isLoading,
    isSaving
  };
}
