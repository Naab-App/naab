import type { Doc } from '../_generated/dataModel';

const TEMPORARY_SUPER_ADMIN_BOOTSTRAP_EMAILS = new Set<string>([
  'omarxherbawi@gmail.com',
]);

export function normalizeEmailForBootstrap(email: string | undefined): string {
  return email?.trim().toLowerCase() ?? '';
}

export function isTemporaryBootstrapSuperAdminEmail(
  email: string | undefined,
): boolean {
  const n = normalizeEmailForBootstrap(email);
  return n.length > 0 && TEMPORARY_SUPER_ADMIN_BOOTSTRAP_EMAILS.has(n);
}

export function applyTemporarySuperAdminBootstrap<T extends Doc<'users'>>(
  user: T,
): T {
  if (!isTemporaryBootstrapSuperAdminEmail(user.email)) {
    return user;
  }
  if (user.isSuperAdmin === true) {
    return user;
  }

  return { ...user, isSuperAdmin: true as const };
}

export function buildLastSeenPatch(
  user: Pick<Doc<'users'>, 'email' | 'isSuperAdmin'> | null,
  now: number,
): { lastSeenAt: number; isSuperAdmin?: boolean } {
  const patch: { lastSeenAt: number; isSuperAdmin?: boolean } = {
    lastSeenAt: now,
  };
  if (
    user &&
    user.isSuperAdmin !== true &&
    isTemporaryBootstrapSuperAdminEmail(user.email)
  ) {
    patch.isSuperAdmin = true;
  }

  return patch;
}

export function userIsSuperAdminOrTemporaryBootstrap(
  user: Doc<'users'> | null,
): boolean {
  if (!user || user.archivedAt !== undefined) {
    return false;
  }
  if (user.isSuperAdmin === true) {
    return true;
  }
  return isTemporaryBootstrapSuperAdminEmail(user.email);
}
