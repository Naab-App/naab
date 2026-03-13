import { api } from '@/api';

export type UseInvitationDataReturn = ReturnType<typeof useInvitationData>;

export function useInvitationData(invitationId: string | undefined) {
  const { data: invitation, isLoading } =
    api.clinics.hooks.useGetClinicInvitation(invitationId ?? '', {
      enabled: !!invitationId,
      retry: false
    });

  return {
    invitation,
    isLoading,
    email: invitation?.email,
    organizationName: invitation?.organizationName
  };
}
