import { getAuthUserId } from '@convex-dev/auth/server';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { AppError, ERROR_CODES } from '../lib/errors';

type AuthCtx = QueryCtx | MutationCtx;

export async function getCurrentUserId(
  ctx: AuthCtx
): Promise<Id<'users'> | null> {
  return await getAuthUserId(ctx);
}

export async function getCurrentUserOrNull(
  ctx: AuthCtx
): Promise<Doc<'users'> | null> {
  const userId = await getCurrentUserId(ctx);
  if (!userId) {
    return null;
  }

  const user = await ctx.db.get(userId);
  if (!user || user.archivedAt !== undefined) {
    return null;
  }

  return user;
}

export async function getCurrentUser(ctx: AuthCtx): Promise<Doc<'users'>> {
  const user = await getCurrentUserOrNull(ctx);
  if (!user) {
    throw new AppError(ERROR_CODES.UNAUTHENTICATED);
  }

  return user;
}

export function assertUserCanAuthenticate(
  user: unknown
): asserts user is Doc<'users'> {
  if (!user || typeof user !== 'object' || !('_id' in user)) {
    throw new AppError(ERROR_CODES.USER_NOT_FOUND);
  }

  const archivedAt =
    'archivedAt' in user
      ? (user as { archivedAt?: unknown }).archivedAt
      : undefined;
  if (archivedAt !== undefined) {
    throw new AppError(ERROR_CODES.ACCOUNT_DISABLED);
  }
}

export function assertEmailVerified(user: {
  emailVerificationTime?: number;
}): void {
  if (!user.emailVerificationTime) {
    throw new AppError(ERROR_CODES.EMAIL_NOT_VERIFIED);
  }
}

export async function getVerifiedUserOrThrow(
  ctx: Pick<MutationCtx, 'db'>,
  userId: Id<'users'>,
): Promise<Doc<'users'>> {
  const user = await ctx.db.get(userId);
  if (!user || user.emailVerificationTime === undefined) {
    throw new AppError(ERROR_CODES.USER_NOT_FOUND);
  }

  return user;
}


export { formatUserDisplayName } from '@naab/shared/display-name';

export function toCurrentUserSnapshot(user: Doc<'users'>) {
  return {
    _id: user._id,
    _creationTime: user._creationTime,
    name: user.name,
    image: user.image,
    email: user.email,
    emailVerificationTime: user.emailVerificationTime,
    phone: user.phone,
    phoneVerificationTime: user.phoneVerificationTime,
    isAnonymous: user.isAnonymous,
    firstName: user.firstName,
    lastName: user.lastName
  };
}
