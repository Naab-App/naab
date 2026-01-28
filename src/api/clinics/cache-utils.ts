import type { QueryClient } from '@tanstack/react-query';

import { authKeys } from '../auth';
import { dentistsKeys } from '../dentists/keys';
import { clinicsKeys } from './keys';
import type {
  ClinicListResponse,
  ClinicResponse,
  ListClinicStaffResponse,
  StaffInvitation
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

export function onErrorClinic(
  queryClient: QueryClient,
  context: ClinicOptimisticContext | undefined
): void {
  if (context?.previousClinic) {
    queryClient.setQueryData(clinicsKeys.active, context.previousClinic);
  }
  if (context?.previousList) {
    queryClient.setQueryData(clinicsKeys.lists(), context.previousList);
  }
}

export function onSettledClinic(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.all });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.active });
  queryClient.invalidateQueries({ queryKey: authKeys.getSession });
}

export async function onMutateInvitationAction(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({ queryKey: clinicsKeys.invitationsList() });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.userInvitations });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.staffList() });
}

export function onSettledInvitation(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.invitationsList() });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.userInvitations });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.staffList() });
}

export async function onMutateMemberAction(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({ queryKey: clinicsKeys.membersList() });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.activeMember });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.activeMemberRole });
  await queryClient.cancelQueries({ queryKey: clinicsKeys.staffList() });
}

export function onSettledMember(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.membersList() });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMember });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.activeMemberRole });
  queryClient.invalidateQueries({ queryKey: clinicsKeys.staffList() });
  queryClient.invalidateQueries({ queryKey: dentistsKeys.all });
}

export async function onMutateStaffAction(
  queryClient: QueryClient
): Promise<void> {
  await queryClient.cancelQueries({ queryKey: clinicsKeys.staffList() });
}

export function onSettledStaff(queryClient: QueryClient): void {
  queryClient.invalidateQueries({ queryKey: clinicsKeys.staffList() });
}

export interface StaffOptimisticContext {
  previousStaff: ListClinicStaffResponse | undefined;
}

export async function onMutateInviteStaffAction(
  queryClient: QueryClient,
  newInvitation: StaffInvitation
): Promise<StaffOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: clinicsKeys.staffList() });

  const previousStaff = queryClient.getQueryData<ListClinicStaffResponse>(
    clinicsKeys.staffList()
  );

  if (previousStaff) {
    queryClient.setQueryData<ListClinicStaffResponse>(clinicsKeys.staffList(), {
      ...previousStaff,
      invitations: [...previousStaff.invitations, newInvitation]
    });
  }

  return { previousStaff };
}

export function onErrorInviteStaff(
  queryClient: QueryClient,
  context: StaffOptimisticContext | undefined
): void {
  if (context?.previousStaff) {
    queryClient.setQueryData(clinicsKeys.staffList(), context.previousStaff);
  }
}
