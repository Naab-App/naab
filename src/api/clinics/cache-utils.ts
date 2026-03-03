import type { QueryClient } from '@tanstack/react-query';
import { auth } from '../auth/index';
import { dentistsKeys } from '../dentists/keys';
import { clinicsKeys } from './keys';
import type {
  ClinicListResponse,
  ClinicResponse,
  ListClinicStaffResponse,
  StaffInvitation,
  UpdateClinicRequest
} from './types';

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
  queryClient.invalidateQueries({ queryKey: auth.keys.getSession });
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
  previousMembers: unknown | undefined;
  previousActiveMember: unknown | undefined;
  previousActiveMemberRole: unknown | undefined;
  previousStaffLists: Map<string, ListClinicStaffResponse>;
}

export async function onMutateMemberAction(
  queryClient: QueryClient
): Promise<MemberOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: clinicsKeys.membersList() });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.activeMember });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.activeMemberRole });
  await queryClient.cancelQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });

  const previousMembers = queryClient.getQueryData(clinicsKeys.membersList());
  const previousActiveMember = queryClient.getQueryData(
    clinicsKeys.activeMember
  );
  const previousActiveMemberRole = queryClient.getQueryData(
    clinicsKeys.activeMemberRole
  );
  const previousStaffLists = saveStaffListQueries(queryClient);

  return {
    previousMembers,
    previousActiveMember,
    previousActiveMemberRole,
    previousStaffLists
  };
}

export function onErrorMember(
  queryClient: QueryClient,
  context: MemberOptimisticContext | undefined
): void {
  if (context?.previousMembers !== undefined) {
    queryClient.setQueryData(
      clinicsKeys.membersList(),
      context.previousMembers
    );
  }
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
  queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMember });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMemberRole });
  queryClient.invalidateQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });
  queryClient.invalidateQueries({ queryKey: dentistsKeys.all });
}

export function onSettledAcceptClinicInvitation(
  queryClient: QueryClient
): void {
  onSettledInvitation(queryClient);
  onSettledClinic(queryClient);
}

export function onSettledLeaveClinic(queryClient: QueryClient): void {
  onSettledInvitation(queryClient);
  onSettledMember(queryClient);
  onSettledClinic(queryClient);
}

export function onSettledConfirmTransfer(queryClient: QueryClient): void {
  onSettledClinic(queryClient);
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMemberRole });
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

export interface StaffOptimisticContext {
  previousStaffLists: Map<string, ListClinicStaffResponse>;
}

export async function onMutateInviteStaffAction(
  queryClient: QueryClient,
  newInvitation: StaffInvitation
): Promise<StaffOptimisticContext> {
  await queryClient.cancelQueries({
    queryKey: clinicsKeys.staff(),
    exact: false
  });

  const previousStaffLists = saveStaffListQueries(queryClient);
  const staffQueries = queryClient.getQueriesData<ListClinicStaffResponse>({
    queryKey: clinicsKeys.staff()
  });

  staffQueries.forEach(([queryKey, data]) => {
    if (!data) return;
    const params = Array.isArray(queryKey)
      ? (queryKey[2] as { role?: string } | undefined)
      : undefined;
    if (params?.role && params.role !== newInvitation.role) {
      return;
    }
    queryClient.setQueryData<ListClinicStaffResponse>(queryKey, {
      ...data,
      invitations: [...data.invitations, newInvitation]
    });
  });

  return { previousStaffLists };
}

export function onErrorInviteStaff(
  queryClient: QueryClient,
  context: StaffOptimisticContext | undefined
): void {
  restoreStaffListQueries(queryClient, context?.previousStaffLists);
}
