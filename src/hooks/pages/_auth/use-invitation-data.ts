import { clinics } from '@/api/clinics';

export type UseInvitationDataReturn = ReturnType<typeof useInvitationData>;

export function useInvitationData(invitationId: string | undefined) {
  const { data: invitation, isLoading } = clinics.useGetClinicInvitation(
    invitationId ?? '',
    { enabled: !!invitationId }
  );
  return {
    invitation,
    isLoading,
    email: invitation?.email,
    organizationName: invitation?.organizationName
  };
}
