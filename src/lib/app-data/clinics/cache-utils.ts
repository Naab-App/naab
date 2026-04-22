import type { QueryClient, QueryKey } from '@/lib/react-query-compat';
import { auth } from '../auth/index';
import { dentistsKeys } from '../dentists/keys';
import { clinicsKeys } from './keys';
import type {
  ClinicListResponse,
  ClinicResponse,
  CreateCurrencyConversionRequest,
  CurrencyConversionBatchResponse,
  GetActiveClinicResponse,
  GetActiveCurrencyConversionResponse,
  ListClinicStaffResponse,
  StaffInvitation,
  UpdateClinicRequest
} from './types';

const INVITE_ROLE_STORAGE_KEY = 'naab.clinics.invite-intended-roles';
const clinicMembersKeys = {
  all: ['clinic-members'] as const
};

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
  invitation: Pick<StaffInvitation, 'id' | 'email' | 'role'>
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

export interface ClinicOptimisticContext {
  previousClinic: ClinicResponse | undefined;
  previousList: ClinicListResponse | undefined;
}

export async function onMutateClinicAction(
  queryClient: QueryClient
): Promise<ClinicOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: clinicsKeys.lists() });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.active });

  const previousClinic = queryClient.getQueryData<ClinicResponse>(
    clinicsKeys.active
  );
  const previousList = queryClient.getQueryData<ClinicListResponse>(
    clinicsKeys.lists()
  );

  return { previousClinic, previousList };
}

export async function onMutateUpdateClinic(
  queryClient: QueryClient,
  updates: UpdateClinicRequest
): Promise<ClinicOptimisticContext> {
  const context = await onMutateClinicAction(queryClient);
  const { previousClinic, previousList } = context;

  const newName = updates?.data?.name;
  if (newName !== undefined && newName !== null && previousClinic) {
    queryClient.setQueryData<ClinicResponse>(clinicsKeys.active, {
      ...previousClinic,
      name: newName
    });

    if (Array.isArray(previousList)) {
      const updatedList = previousList.map((org) =>
        org.id === previousClinic.id ? { ...org, name: newName } : org
      );
      queryClient.setQueryData<ClinicListResponse>(
        clinicsKeys.lists(),
        updatedList
      );
    }
  }

  return context;
}

export function onErrorClinic(
  queryClient: QueryClient,
  context: ClinicOptimisticContext | undefined
): void {
  if (context?.previousClinic !== undefined) {
    queryClient.setQueryData(clinicsKeys.active, context.previousClinic);
  }
  if (context?.previousList !== undefined) {
    queryClient.setQueryData(clinicsKeys.lists(), context.previousList);
  }
}

export function onSettledClinic(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
}

export interface InvitationOptimisticContext {
  previousInvitations: unknown | undefined;
  previousUserInvitations: unknown | undefined;
  previousStaffLists: Map<string, ListClinicStaffResponse>;
}

function saveStaffListQueries(
  queryClient: QueryClient
): Map<string, ListClinicStaffResponse> {
  const allStaffQueries = queryClient.getQueriesData<ListClinicStaffResponse>({
    queryKey: clinicsKeys.staff()
  });

  return new Map(
    allStaffQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as ListClinicStaffResponse
      ])
  );
}

function restoreStaffListQueries(
  queryClient: QueryClient,
  previousStaffLists: Map<string, ListClinicStaffResponse> | undefined
): void {
  if (!previousStaffLists) return;
  previousStaffLists.forEach((data, keyStr) => {
    const key = JSON.parse(keyStr) as readonly unknown[];
    queryClient.setQueryData(key, data);
  });
}

export async function onMutateInvitationAction(
  queryClient: QueryClient
): Promise<InvitationOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: clinicsKeys.invitationsList() });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.userInvitations });
  await queryClient.cancelQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });

  const previousInvitations = queryClient.getQueryData(
    clinicsKeys.invitationsList()
  );
  const previousUserInvitations = queryClient.getQueryData(
    clinicsKeys.userInvitations
  );
  const previousStaffLists = saveStaffListQueries(queryClient);

  return { previousInvitations, previousUserInvitations, previousStaffLists };
}

export function onErrorInvitation(
  queryClient: QueryClient,
  context: InvitationOptimisticContext | undefined
): void {
  if (context?.previousInvitations !== undefined) {
    queryClient.setQueryData(
      clinicsKeys.invitationsList(),
      context.previousInvitations
    );
  }
  if (context?.previousUserInvitations !== undefined) {
    queryClient.setQueryData(
      clinicsKeys.userInvitations,
      context.previousUserInvitations
    );
  }
  restoreStaffListQueries(queryClient, context?.previousStaffLists);
}

export function onSettledInvitation(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
  queryClient.invalidateQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });
}

export interface MemberOptimisticContext {
  previousClinicMemberQueries: Array<[QueryKey, unknown]>;
  previousActiveMember: unknown | undefined;
  previousActiveMemberRole: unknown | undefined;
  previousStaffLists: Map<string, ListClinicStaffResponse>;
}

function restoreClinicMemberQueries(
  queryClient: QueryClient,
  snapshots: Array<[QueryKey, unknown]> | undefined
): void {
  if (!snapshots) {
    return;
  }

  for (const [queryKey, data] of snapshots) {
    queryClient.setQueryData(queryKey, data);
  }
}

export async function onMutateMemberAction(
  queryClient: QueryClient
): Promise<MemberOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: clinicMembersKeys.all });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.activeMember });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.activeMemberRole });
  await queryClient.cancelQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });

  const previousClinicMemberQueries = queryClient.getQueriesData({
    queryKey: clinicMembersKeys.all
  });
  const previousActiveMember = queryClient.getQueryData(
    clinicsKeys.activeMember
  );
  const previousActiveMemberRole = queryClient.getQueryData(
    clinicsKeys.activeMemberRole
  );
  const previousStaffLists = saveStaffListQueries(queryClient);

  return {
    previousClinicMemberQueries,
    previousActiveMember,
    previousActiveMemberRole,
    previousStaffLists
  };
}

export function onErrorMember(
  queryClient: QueryClient,
  context: MemberOptimisticContext | undefined
): void {
  restoreClinicMemberQueries(
    queryClient,
    context?.previousClinicMemberQueries
  );
  if (context?.previousActiveMember !== undefined) {
    queryClient.setQueryData(
      clinicsKeys.activeMember,
      context.previousActiveMember
    );
  }
  if (context?.previousActiveMemberRole !== undefined) {
    queryClient.setQueryData(
      clinicsKeys.activeMemberRole,
      context.previousActiveMemberRole
    );
  }
  restoreStaffListQueries(queryClient, context?.previousStaffLists);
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

export interface CurrencyConversionOptimisticContext {
  previousActiveCurrencyConversion:
    | GetActiveCurrencyConversionResponse
    | undefined;
  previousActiveClinic: GetActiveClinicResponse | undefined;
  tempConversionId: string;
}

function inferSourceCurrency(
  activeClinic: GetActiveClinicResponse | undefined,
  previousActiveCurrencyConversion:
    | GetActiveCurrencyConversionResponse
    | undefined,
  targetCurrency: string
): string {
  if (activeClinic?.currency) {
    return activeClinic.currency;
  }

  if (previousActiveCurrencyConversion?.fromCurrency) {
    return previousActiveCurrencyConversion.fromCurrency;
  }

  return targetCurrency === 'USD' ? 'ILS' : 'USD';
}

export async function onMutateCreateCurrencyConversion(
  queryClient: QueryClient,
  body: CreateCurrencyConversionRequest
): Promise<CurrencyConversionOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: clinicsKeys.activeCurrencyConversion
  });

  const previousActiveCurrencyConversion =
    queryClient.getQueryData<GetActiveCurrencyConversionResponse>(
      clinicsKeys.activeCurrencyConversion
    );
  const previousActiveClinic =
    queryClient.getQueryData<GetActiveClinicResponse>(clinicsKeys.active);
  const tempConversionId = `temp-currency-conversion-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  const optimisticConversion: CurrencyConversionBatchResponse = {
    id: tempConversionId,
    organizationId: previousActiveClinic?.id ?? '',
    fromCurrency: inferSourceCurrency(
      previousActiveClinic,
      previousActiveCurrencyConversion,
      body.targetCurrency
    ),
    toCurrency: body.targetCurrency,
    rate: body.rate,
    status: 'pending',
    requestedAt: now,
    startedAt: null,
    completedAt: null,
    errorMessage: null,
    affectedRowCounts: null,
    note: null
  };

  queryClient.setQueryData<GetActiveCurrencyConversionResponse>(
    clinicsKeys.activeCurrencyConversion,
    optimisticConversion
  );
  queryClient.setQueryData<CurrencyConversionBatchResponse>(
    clinicsKeys.currencyConversionDetail(tempConversionId),
    optimisticConversion
  );

  return {
    previousActiveCurrencyConversion,
    previousActiveClinic,
    tempConversionId
  };
}

export function onErrorCurrencyConversion(
  queryClient: QueryClient,
  context: CurrencyConversionOptimisticContext | undefined
): void {
  if (!context) {
    queryClient.invalidateQueries({
      queryKey: clinicsKeys.activeCurrencyConversion
    });

    return;
  }

  queryClient.setQueryData(
    clinicsKeys.activeCurrencyConversion,
    context.previousActiveCurrencyConversion
  );
  queryClient.removeQueries({
    queryKey: clinicsKeys.currencyConversionDetail(context.tempConversionId)
  });
}

export function onSuccessCurrencyConversion(
  queryClient: QueryClient,
  data: CurrencyConversionBatchResponse,
  context: CurrencyConversionOptimisticContext | undefined
): void {
  queryClient.setQueryData<GetActiveCurrencyConversionResponse>(
    clinicsKeys.activeCurrencyConversion,
    data
  );
  queryClient.setQueryData<CurrencyConversionBatchResponse>(
    clinicsKeys.currencyConversionDetail(data.id),
    data
  );

  if (context?.tempConversionId && context.tempConversionId !== data.id) {
    queryClient.removeQueries({
      queryKey: clinicsKeys.currencyConversionDetail(context.tempConversionId)
    });
  }
}

export async function onMutateStaffAction(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });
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

export async function onMutateCancelInvitation(
  queryClient: QueryClient,
  invitationId: string
): Promise<InvitationOptimisticContext> {
  const context = await onMutateInvitationAction(queryClient);

  const staffQueries = queryClient.getQueriesData<ListClinicStaffResponse>({
    queryKey: clinicsKeys.staff()
  });

  staffQueries.forEach(([queryKey, data]) => {
    if (!data) return;
    const filtered = data.invitations.filter((inv) => inv.id !== invitationId);
    if (filtered.length !== data.invitations.length) {
      queryClient.setQueryData<ListClinicStaffResponse>(queryKey, {
        ...data,
        invitations: filtered
      });
    }
  });

  return context;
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
