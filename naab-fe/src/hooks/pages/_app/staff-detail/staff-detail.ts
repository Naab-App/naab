import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DentistListItem } from '@/lib/convex/data/dentists/types';
import type {
  StaffGroupedPermissionsResponse,
  StaffMemberPermissionsResponse,
  StaffPermissionGroup,
  StaffPermissionItem
} from '@/lib/convex/data/staff';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  DASHBOARD_INFORMATION_RESOURCES,
  DASHBOARD_INFORMATION_RESOURCE_KEY,
  MERGED_RESOURCE_KEY,
  RESOURCES_TO_MERGE,
  STAFF_PERMISSION_UI_GROUPS
} from '@/constants/pages/_app/staff-detail';
import {
  applyStaffPermissionToggle,
  getStaffBackendPermissionNames
} from '@/hooks/pages/_app/staff-detail/permission-toggle';
import { useDialogsStore } from '@/stores/dialogs/store';

function areStringSetsEqual(a: Set<string>, b: Set<string>) {
  if (a === b) return true;
  if (a.size !== b.size) return false;

  for (const value of a) {
    if (!b.has(value)) return false;
  }

  return true;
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
        getStaffBackendPermissionNames(permission.name).every(
          (permissionName) =>
            availableBackendPermissionNames.has(permissionName)
        )
      )
    }))
    .filter((group) => group.permissions.length > 0);
}

function getKeyboardEventTarget(event: KeyboardEvent): HTMLElement | null {
  if (event.target instanceof HTMLElement) {
    return event.target;
  }

  return document.activeElement instanceof HTMLElement
    ? document.activeElement
    : null;
}

function shouldDeferEnterSaveToFocusedElement(target: HTMLElement | null) {
  return !!target?.closest('button, a[href]');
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

interface StaffMemberForList {
  id: string;
  userId: string;
  name: string;
  email: string;
  image: string | null;
  role: string;
  isDentist: boolean;
  color: string | null;
}

export type UseStaffDetailHook = ReturnType<typeof useStaffDetail>;

export function useStaffDetail(props: StaffDetailPropsHook) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { searchQuery, setSearchQuery } = props;
  const hasOpenDialogs = useDialogsStore(
    (state) => state.openDialogs.size > 0 || state.registeredDialogs.size > 0
  );
  const [pendingPermissions, setPendingPermissions] =
    useState<Set<string> | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const setMemberPermissions = staffHooks.useSetStaffMemberPermissions();

  const dentistByUserId = useMemo(() => {
    const dentistsArray = Array.isArray(props.dentistsData?.data)
      ? props.dentistsData.data
      : [];

    return new Map(
      dentistsArray.map((dentist) => [
        String(dentist.userId),
        { color: dentist.color ?? null }
      ])
    );
  }, [props.dentistsData]);

  const allMembers: StaffMemberForList[] = useMemo(() => {
    return props.membersData.map((member) => {
      const dentist = dentistByUserId.get(member.userId);

      return {
        id: member.id,
        userId: member.userId,
        name: member.user.name,
        email: member.user.email,
        image: member.user.image,
        role: member.role,
        isDentist: !!dentist,
        color: dentist?.color ?? null
      };
    });
  }, [props.membersData, dentistByUserId]);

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

  const selectedMemberIsOwner = selectedMember?.role === 'owner';

  const hasEditableMembers = useMemo(() => {
    return allMembers.some((member) => member.role !== 'owner');
  }, [allMembers]);

  const staffListEmptyMessageKey = useMemo(() => {
    if (filteredMembers.length > 0) {
      return null;
    }

    if (searchQuery.trim() && hasEditableMembers) {
      return 'common.dataTable.criteriaEmptyDescription' as const;
    }

    return 'staffPermissions.noMembers' as const;
  }, [filteredMembers.length, hasEditableMembers, searchQuery]);

  const isPermissionsReadOnly =
    selectedMemberIsOwner || !props.canEditPermissions;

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
  const canSaveChanges =
    !!pendingPermissions &&
    !!props.clinicId &&
    props.canEditPermissions &&
    hasUnsavedChanges &&
    !isSaving &&
    selectedMember?.role !== 'owner';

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
      const nextPermissions = applyStaffPermissionToggle({
        currentPermissions,
        permissionGroups: rawPermissionGroups,
        permissionName
      });

      setPendingPermissions(
        areStringSetsEqual(nextPermissions, serverPermissions)
          ? null
          : nextPermissions
      );
    },
    [
      pendingPermissions,
      props.canEditPermissions,
      rawPermissionGroups,
      serverPermissions
    ]
  );

  const handleSaveChanges = useCallback(() => {
    if (!pendingPermissions || !canSaveChanges) {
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
    canSaveChanges,
    pendingPermissions,
    selectedMemberId,
    setMemberPermissions,
    t
  ]);

  useHotkey(
    'Enter',
    (event: KeyboardEvent) => {
      if (event.isComposing || event.repeat || event.defaultPrevented) {
        return;
      }
      if (shouldDeferEnterSaveToFocusedElement(getKeyboardEventTarget(event))) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      handleSaveChanges();
    },
    {
      enabled: canSaveChanges && !hasOpenDialogs,
      ignoreInputs: true,
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: 'allow'
    }
  );

  const handleDiscardChanges = useCallback(() => {
    setPendingPermissions(null);
  }, []);

  return {
    searchQuery,
    setSearchQuery,
    allMembers,
    filteredMembers,
    staffListEmptyMessageKey,
    selectedMemberId,
    selectedMember,
    selectedMemberIsOwner,
    isPermissionsReadOnly,
    selectMember,
    permissionGroups,
    enabledPermissions,
    rolePermissions,
    overrideEffects,
    getBackendPermissionNames: getStaffBackendPermissionNames,
    hasCustomPermissions,
    hasUnsavedChanges,
    canSaveChanges,
    handleTogglePermission,
    handleSaveChanges,
    handleDiscardChanges,
    canEditPermissions: props.canEditPermissions,
    isLoading: props.isLoading,
    isSaving
  };
}
