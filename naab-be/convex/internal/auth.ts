import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import { recycleUnverifiedPasswordSignup as recycleUnverifiedPasswordSignupModel } from '../model/auth/recycleUnverifiedSignup';

export const recycleUnverifiedPasswordSignup = internalMutation({
  args: {
    email: v.string()
  },
  handler: async (ctx, args) => {
    return await recycleUnverifiedPasswordSignupModel(ctx, args.email);
  }
});
