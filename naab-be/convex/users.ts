import { getAuthUserId } from '@convex-dev/auth/server';
import { v } from 'convex/values';
import { internal } from './_generated/api';
import { action, internalMutation, query } from './_generated/server';
import { authedMutation } from './functions';
import { sendSesEmail } from './lib/email/ses';
import { createVerificationCodeEmail } from './lib/email/templates';
import { AppError, ERROR_CODES } from './lib/errors';
import {
  confirmPasswordChange as confirmPasswordChangeModel,
  preparePasswordChangeOtp as preparePasswordChangeOtpModel
} from './model/auth/passwordChange';
import {
  applyTemporarySuperAdminBootstrap,
  buildLastSeenPatch
} from './model/superAdminBootstrap';
import { getCurrentUserId, getCurrentUserOrNull } from './model/users';
import {
  authAccountValidator,
  currentUserValidator
} from './model/users/validators';

export const getCurrentUser = query({
  args: {},
  returns: v.union(currentUserValidator, v.null()),
  handler: async (ctx) => {
    const user = await getCurrentUserOrNull(ctx);
    return user ? applyTemporarySuperAdminBootstrap(user) : null;
  }
});

export const listCurrentUserAuthAccounts = query({
  args: {},
  returns: v.array(authAccountValidator),
  handler: async (ctx) => {
    const userId = await getCurrentUserId(ctx);
    if (!userId) {
      return [];
    }

    const accounts = await ctx.db
      .query('authAccounts')
      .withIndex('userIdAndProvider', (q) => q.eq('userId', userId))
      .collect();

    return accounts.map((account) => ({
      providerId: account.provider,
      providerAccountId: account.providerAccountId
    }));
  }
});

export const touchLastSeen = authedMutation({
  args: {},
  returns: v.object({
    lastSeenAt: v.number()
  }),
  handler: async (ctx) => {
    const now = Date.now();
    const raw = await ctx.db.get(ctx.userId);
    await ctx.db.patch(ctx.userId, buildLastSeenPatch(raw, now));

    return { lastSeenAt: now };
  }
});

export const preparePasswordChangeOtp = internalMutation({
  args: {
    userId: v.id('users'),
    currentPassword: v.string()
  },
  returns: v.object({
    email: v.string(),
    code: v.string()
  }),
  handler: async (ctx, args) => {
    return await preparePasswordChangeOtpModel(ctx, args);
  }
});

export const requestPasswordChangeOtp = action({
  args: {
    currentPassword: v.string()
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new AppError(ERROR_CODES.UNAUTHENTICATED);
    }

    const result = await ctx.runMutation(
      internal.users.preparePasswordChangeOtp,
      {
        userId,
        currentPassword: args.currentPassword
      }
    );
    const message = createVerificationCodeEmail({ code: result.code });
    await sendSesEmail({
      to: result.email,
      subject: message.subject,
      text: message.text,
      html: message.html
    });

    return null;
  }
});

export const confirmPasswordChange = authedMutation({
  args: {
    code: v.string(),
    newPassword: v.string()
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    await confirmPasswordChangeModel(ctx, {
      userId: ctx.userId,
      currentUser: ctx.currentUser,
      code: args.code,
      newPassword: args.newPassword
    });

    return null;
  }
});
