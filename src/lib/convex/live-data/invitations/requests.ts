import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  AcceptInvitationRequest,
  AcceptInvitationResponse,
  PendingInvitationItem,
  RejectInvitationRequest,
  RejectInvitationResponse
} from '../common/api-types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

export const functions = {
  listMine: async (): Promise<PendingInvitationItem[]> => {
    return await requireConvexClient().query(
      convexApi.invitations.listMine,
      {}
    );
  },
  accept: async (
    body: AcceptInvitationRequest
  ): Promise<AcceptInvitationResponse> => {
    return await requireConvexClient().mutation(
      convexApi.invitations.accept,
      body
    );
  },
  reject: async (
    body: RejectInvitationRequest
  ): Promise<RejectInvitationResponse> => {
    return await requireConvexClient().mutation(
      convexApi.invitations.reject,
      body
    );
  }
};
