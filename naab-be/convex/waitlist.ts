import { v } from 'convex/values';
import { mutation } from './_generated/server';
import { AppError, ERROR_CODES } from './lib/errors';

function normalizeOptionalString(value: string | undefined): string | undefined {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : undefined;
}

const waitlistSubmitResultValidator = v.object({
  success: v.literal(true),
  data: v.object({
    received: v.literal(true)
  }),
  timestamp: v.string()
});

export const submit = mutation({
  args: {
    email: v.string(),
    firstName: v.optional(v.string()),
    lastName: v.optional(v.string())
  },
  returns: waitlistSubmitResultValidator,
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    if (email.length === 0) {
      throw new AppError(ERROR_CODES.EMAIL_REQUIRED);
    }

    const timestamp = Date.now();
    const existing = await ctx.db
      .query('waitlistApplications')
      .withIndex('by_email', (q) => q.eq('email', email))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        firstName: normalizeOptionalString(args.firstName),
        lastName: normalizeOptionalString(args.lastName),
        updatedAt: timestamp
      });
    } else {
      await ctx.db.insert('waitlistApplications', {
        email,
        firstName: normalizeOptionalString(args.firstName),
        lastName: normalizeOptionalString(args.lastName),
        createdAt: timestamp,
        updatedAt: timestamp
      });
    }

    return {
      success: true as const,
      data: { received: true as const },
      timestamp: new Date(timestamp).toISOString()
    };
  }
});
