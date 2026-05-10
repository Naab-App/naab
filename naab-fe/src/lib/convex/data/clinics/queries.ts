import { api as convexApi } from '@/lib/convex/api';
import { makeConvexQuery } from '@/lib/convex/query-options';

export const queries = {
  list: makeConvexQuery(convexApi.clinics.listForSelection),

  active: makeConvexQuery(convexApi.clinics.getActive),

  detail: makeConvexQuery(convexApi.clinics.get),

  userInvitations: makeConvexQuery(convexApi.invitations.listMine),

  eligibleOwners: makeConvexQuery(convexApi.accountDeletion.getEligibleOwners),

  slugAvailability: makeConvexQuery(convexApi.clinics.checkSlug)
};

export const toClinicListRequestArgs = queries.list.args;
export const toActiveClinicRequestArgs = queries.active.args;
export const toClinicDetailRequestArgs = queries.detail.args;
export const toUserInvitationsRequestArgs = queries.userInvitations.args;
export const toEligibleOwnersRequestArgs = queries.eligibleOwners.args;
export const toClinicSlugAvailabilityRequestArgs =
  queries.slugAvailability.args;
