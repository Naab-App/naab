import type { QueryClient } from '@/lib/react-query-compat';
import { auth } from '../auth/index';
import { dentistsKeys } from '../dentists/keys';
import { clinicsKeys } from './keys';
import type { CurrencyConversionBatchResponse, ListClinicStaffResponse } from './types';

const clinicMembersKeys = {
  all: ['clinic-members'] as const
};

const INVITE_ROLE_STORAGE_KEY = 'naab.clinics.invite-intended-roles';
const pendingInviteRolesByEmail = new Map<string, string>();
const persistedInviteRolesById = new Map<string, string>();

let arePersistedInviteRolesLoaded = false;

function normalizeInviteEmail(email: string): string {
  return email.trim().toLowerCase();
}

function canUseInviteRoleStorage(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.sessionStorage !== 'undefined'
  );
}

function loadPersistedInviteRoles(): void {
  if (arePersistedInviteRolesLoaded || !canUseInviteRoleStorage()) {
    arePersistedInviteRolesLoaded = true;

    return;
  }

  try {
    const storedValue = window.sessionStorage.getItem(INVITE_ROLE_STORAGE_KEY);

    if (!storedValue) {
      arePersistedInviteRolesLoaded = true;

      return;
    }

    const parsedValue = JSON.parse(storedValue) as Record<string, unknown>;

    Object.entries(parsedValue).forEach(([invitationId, role]) => {
      if (typeof role === 'string') {
        persistedInviteRolesById.set(invitationId, role);
      }
    });
  } catch {
    if (canUseInviteRoleStorage()) {
      window.sessionStorage.removeItem(INVITE_ROLE_STORAGE_KEY);
    }
  }

  arePersistedInviteRolesLoaded = true;
}

function syncPersistedInviteRoles(): void {
  loadPersistedInviteRoles();

  if (!canUseInviteRoleStorage()) {
    return;
  }

  window.sessionStorage.setItem(
    INVITE_ROLE_STORAGE_KEY,
    JSON.stringify(Object.fromEntries(persistedInviteRolesById))
  );
}

export function setInviteIntendedRole(email: string, role: string): void {
  pendingInviteRolesByEmail.set(normalizeInviteEmail(email), role);
}

export function persistInviteIntendedRole(
  invitationId: string,
  role: string
): void {
  if (!invitationId) {
    return;
  }

  loadPersistedInviteRoles();
  persistedInviteRolesById.set(invitationId, role);
  syncPersistedInviteRoles();
}

export function resolveInviteIntendedRole(
  invitation: { id: string; email: string; role: string }
): string {
  loadPersistedInviteRoles();

  const persistedRole = persistedInviteRolesById.get(invitation.id);

  if (persistedRole) {
    return persistedRole;
  }

  const pendingRole = pendingInviteRolesByEmail.get(
    normalizeInviteEmail(invitation.email)
  );

  return pendingRole ?? invitation.role;
}

export function clearInviteIntendedRole(reference: {
  email?: string;
  invitationId?: string;
}): void {
  if (reference.email) {
    pendingInviteRolesByEmail.delete(normalizeInviteEmail(reference.email));
  }

  if (reference.invitationId) {
    loadPersistedInviteRoles();
    persistedInviteRolesById.delete(reference.invitationId);
    syncPersistedInviteRoles();
  }
}

export function onSettledClinic(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
}

export function onSettledInvitation(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
  queryClient.invalidateQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });
}

export function onSettledMember(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicMembersKeys.all });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMember });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMemberRole });
  queryClient.invalidateQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });
  queryClient.invalidateQueries({ queryKey: dentistsKeys.all });
}

export function onSettledLeaveClinic(queryClient: QueryClient): void {
  onSettledInvitation(queryClient);
  onSettledMember(queryClient);
  onSettledClinic(queryClient);
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
}

export function onSettledConfirmTransfer(queryClient: QueryClient): void {
  onSettledClinic(queryClient);
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMemberRole });
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
}

export function onSuccessCurrencyConversion(
  queryClient: QueryClient,
  data: CurrencyConversionBatchResponse
): void {
  queryClient.setQueryData(
    clinicsKeys.activeCurrencyConversion,
    data
  );
  queryClient.setQueryData(
    clinicsKeys.currencyConversionDetail(data.id),
    data
  );
}

export function onSettledStaff(queryClient: QueryClient): void {
  queryClient.invalidateQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });
}

export function onSettledCancelStaffInvitation(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
}

export function patchInvitationRole(
  queryClient: QueryClient,
  invitationId: string,
  intendedRole: string
): void {
  const staffQueries = queryClient.getQueriesData<ListClinicStaffResponse>({
    queryKey: clinicsKeys.staff()
  });

  staffQueries.forEach(([queryKey, data]) => {
    if (!data) return;
    const patched = data.invitations.map((inv) =>
      inv.id === invitationId ? { ...inv, role: intendedRole } : inv
    );
    if (patched.some((inv, i) => inv !== data.invitations[i])) {
      queryClient.setQueryData<ListClinicStaffResponse>(queryKey, {
        ...data,
        invitations: patched
      });
    }
  });
}
