import { internalMutation } from '../_generated/server';
import { ensureRbacSeeded } from '../model/authz/rbacSeed';

export const seed = internalMutation({
  args: {},
  handler: async (ctx) => {
    await ensureRbacSeeded(ctx);
  }
});
