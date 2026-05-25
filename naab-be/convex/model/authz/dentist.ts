import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { PERMISSIONS, RBAC } from '../../lib/rbac/constants';

type ReadCtx = Pick<QueryCtx | MutationCtx, 'db'>;

export type DentistScopedAccess = 'all' | 'own' | 'none';

export async function findDentistByMember(
  ctx: ReadCtx,
  memberId: Id<'clinicMembers'>
): Promise<Doc<'dentists'> | null> {
  const dentists = await ctx.db
    .query('dentists')
    .withIndex('by_member', (q) => q.eq('memberId', memberId))
    .collect();

  return dentists.find((dentist) => dentist.deletedAt === undefined) ?? null;
}


export async function resolveDentistUser(
  ctx: ReadCtx,
  dentistId: Id<'dentists'>
): Promise<{
  dentist: Doc<'dentists'>;
  member: Doc<'clinicMembers'>;
  userId: Id<'users'>;
} | null> {
  const dentist = await ctx.db.get(dentistId);
  if (!dentist || dentist.deletedAt !== undefined) {
    return null;
  }

  const member = await ctx.db.get(dentist.memberId);
  if (!member || member.deletedAt !== undefined) {
    return null;
  }

  return { dentist, member, userId: member.userId };
}

export async function requireDentistForClinic(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  dentistId: Id<'dentists'>
): Promise<Doc<'dentists'>> {
  const resolved = await resolveDentistUser(ctx, dentistId);
  if (!resolved || resolved.member.clinicId !== clinicId) {
    throw new AppError(ERROR_CODES.DENTIST_NOT_FOUND);
  }

  return resolved.dentist;
}

function scopedAccessFor(
  memberCtx: {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
  },
  ownReadPermission: string,
  otherReadPermission: string
): DentistScopedAccess {
  if (
    memberCtx.permissions.has(RBAC.OWNER_WILDCARD) ||
    memberCtx.permissions.has(otherReadPermission)
  ) {
    return 'all';
  }

  if (memberCtx.dentistId && memberCtx.permissions.has(ownReadPermission)) {
    return 'own';
  }

  return 'none';
}

export function visitScopeFor(memberCtx: {
  permissions: ReadonlySet<string>;
  dentistId: Id<'dentists'> | null;
}): DentistScopedAccess {
  return scopedAccessFor(
    memberCtx,
    PERMISSIONS.MY_VISITS_READ,
    PERMISSIONS.OTHER_VISITS_READ
  );
}

export function treatmentPlanScopeFor(memberCtx: {
  permissions: ReadonlySet<string>;
  dentistId: Id<'dentists'> | null;
}): DentistScopedAccess {
  return scopedAccessFor(
    memberCtx,
    PERMISSIONS.MY_TREATMENT_PLANS_READ,
    PERMISSIONS.OTHER_TREATMENT_PLANS_READ
  );
}

export function invoiceScopeFor(memberCtx: {
  permissions: ReadonlySet<string>;
  dentistId: Id<'dentists'> | null;
}): DentistScopedAccess {
  return scopedAccessFor(
    memberCtx,
    PERMISSIONS.MY_INVOICES_READ,
    PERMISSIONS.OTHER_INVOICES_READ
  );
}

export function prescriptionScopeFor(memberCtx: {
  permissions: ReadonlySet<string>;
  dentistId: Id<'dentists'> | null;
}): DentistScopedAccess {
  return scopedAccessFor(
    memberCtx,
    PERMISSIONS.MY_PRESCRIPTIONS_READ,
    PERMISSIONS.OTHER_PRESCRIPTIONS_READ
  );
}

export function canAccessOwnedDentistResource(
  memberCtx: {
    permissions: ReadonlySet<string>;
    dentistId: Id<'dentists'> | null;
  },
  resourceDentistId: Id<'dentists'> | null,
  ownReadPermission: string,
  otherReadPermission: string
): boolean {
  const scope = scopedAccessFor(memberCtx, ownReadPermission, otherReadPermission);
  if (scope === 'all') {
    return true;
  }

  return scope === 'own' && memberCtx.dentistId !== null && memberCtx.dentistId === resourceDentistId;
}
