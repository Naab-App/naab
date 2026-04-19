import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  CancelClinicMemberInviteRequest,
  CancelClinicMemberInviteResponse,
  ClinicMemberRow,
  InviteClinicMemberRequest,
  InviteClinicMemberResponse
} from './types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export const functions = {
  listMembers: async (clinicId: string): Promise<ClinicMemberRow[]> => {
    return await requireConvexClient().query(convexApi.clinicMembers.list, {
      clinicId
    });
  },
  inviteMember: async (
    body: InviteClinicMemberRequest
  ): Promise<InviteClinicMemberResponse> => {
    return await requireConvexClient().mutation(
      convexApi.clinicMembers.invite,
      body
    );
  },
  cancelInvite: async (
    body: CancelClinicMemberInviteRequest
  ): Promise<CancelClinicMemberInviteResponse> => {
    return await requireConvexClient().mutation(
      convexApi.clinicMembers.cancelInvite,
      body
    );
  }
};
