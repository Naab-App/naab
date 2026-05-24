import { v } from 'convex/values';
import { authedMutation, authedQuery } from './functions';
import { NAAB_BACKEND_VERSION } from './lib/naabBackendVersion';
import {
  updateClinicProfileForOwner,
  updateCurrentUserProfile
} from './model/settings';

export const updateCurrentUser = authedMutation({
  args: {
    name: v.optional(v.string()),
    image: v.optional(v.union(v.string(), v.null()))
  },
  handler: async (ctx, args) => updateCurrentUserProfile(ctx, args)
});

export const getBackendVersion = authedQuery({
  args: {},
  handler: async () => ({ version: NAAB_BACKEND_VERSION })
});

export const updateClinicProfile = authedMutation({
  args: {
    clinicId: v.id('clinics'),
    name: v.optional(v.string()),
    logo: v.optional(v.union(v.string(), v.null()))
  },
  handler: async (ctx, args) => updateClinicProfileForOwner(ctx, args)
});
