import { useCallback, useEffect, useMemo, useState } from 'react';
import type { DentistListItem } from '@/lib/convex/data/dentists/types';
import type {
  StaffGroupedPermissionsResponse,
  StaffMemberPermissionsResponse
} from '@/lib/convex/data/staff';
import { hooks as staffHooks } from '@/lib/convex/data/staff';
import { useHotkey } from '@tanstack/react-hotkeys';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import {
  buildStaffDetailPermissionGroups,
  buildStaffDetailRawPermissionGroups
} from '@/hooks/pages/_app/staff-detail/staff-detail-permission-groups';
import {
  buildStaffDetailOverrideEffects,
  resolveStaffDetailHasCustomPermissions
} from '@/hooks/pages/_app/staff-detail/staff-detail-permission-state';
import {
  buildStaffMembersForList,
  filterStaffMembersForList
} from '@/hooks/pages/_app/staff-detail/staff-detail-members';
import {
  areStringSetsEqual,
  getKeyboardEventTarget,
  shouldDeferEnterSaveToFocusedElement
} from '@/hooks/pages/_app/staff-detail/staff-detail-utils';
import {
  applyStaffPermissionToggle,
  getStaffBackendPermissionNames
} from '@/hooks/pages/_app/staff-detail/permission-toggle';
import { useDialogsStore } from '@/stores/dialogs/store';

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

  const allMembers = useMemo(
    () => buildStaffMembersForList(props.membersData, props.dentistsData),
    [props.dentistsData, props.membersData]
  );

  const filteredMembers = useMemo(
    () => filterStaffMembersForList(allMembers, searchQuery),
    [allMembers, searchQuery]
  );

  const selectedMemberId = props.memberId;

  const selectedMember = useMemo(() => {
    return allMembers.find((member) => member.id === selectedMemberId) ?? null;
  }, [allMembers, selectedMemberId]);

  const rawPermissionGroups = useMemo(
    () => buildStaffDetailRawPermissionGroups(props.groupedPermissions),
    [props.groupedPermissions]
  );

  const permissionGroups = useMemo(
    () => buildStaffDetailPermissionGroups(props.groupedPermissions),
    [props.groupedPermissions]
  );

  const serverPermissions = useMemo<Set<string>>(() => {
    const perms = props.memberPermissions?.permissions ?? [];

    return new Set(perms);
  }, [props.memberPermissions]);

  const rolePermissions = useMemo<Set<string>>(() => {
    const perms = props.memberPermissions?.rolePermissions ?? [];

    return new Set(perms);
  }, [props.memberPermissions]);

  const enabledPermissions = useMemo(() => {
    return pendingPermissions ?? serverPermissions;
  }, [pendingPermissions, serverPermissions]);

  const overrideEffects = useMemo(
    () =>
      buildStaffDetailOverrideEffects({
        pendingPermissions,
        rolePermissions,
        serverPermissions,
        memberPermissions: props.memberPermissions
      }),
    [
      pendingPermissions,
      props.memberPermissions,
      rolePermissions,
      serverPermissions
    ]
  );

  const hasUnsavedChanges = useMemo(() => {
    if (!pendingPermissions) return false;

    return !areStringSetsEqual(pendingPermissions, serverPermissions);
  }, [pendingPermissions, serverPermissions]);

  const hasCustomPermissions = resolveStaffDetailHasCustomPermissions({
    pendingPermissions,
    overrideEffects,
    memberPermissions: props.memberPermissions
  });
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
    selectedMemberId,
    selectedMember,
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
