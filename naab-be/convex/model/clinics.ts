import { getAuthSessionId } from '@convex-dev/auth/server';
import type { GenericActionCtx, GenericDataModel } from 'convex/server';
import { DEFAULT_CURRENCY } from '@naab/shared/currency';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import { AppError, ERROR_CODES } from '../lib/errors';
import { isDefined } from '../lib/listing';
import { SYSTEM_ROLES } from '../lib/rbac/constants';
import { normalizeOptionalPublicAssetUrl } from '../lib/s3';
import {
  buildClinicSubscriptionInfo,
  DEFAULT_STARTER_TRIAL_PLAN
} from '../lib/subscriptions';
import { verifyUserPassword } from './auth/password';
import { findDentistByMember } from './authz/dentist';
import { loadMemberContext } from './authz/memberContext';
import {
  getMemberStatus,
  isActiveMember,
  loadMember
} from './authz/membership';
import { ensureRbacSeeded } from './authz/rbacSeed';
import { getSystemRoleIdByName } from './authz/roles';
import { insertDefaultMainBranch, listActiveClinicBranches } from './branches';
import { now } from '../lib/time';
import {
  DEFAULT_OWNER_DENTIST_COMMISSION_RATE,
  insertDefaultDentistForMember
} from './dentistProfile';
import { grantClinicPlanTrialIfAvailable } from './subscriptions';
import { refreshStaffMemberSearchText } from './staffSearch';
import { assertEmailVerified } from './users';

type ReadCtx = QueryCtx | MutationCtx;

export function normalizeOptionalClinicLogo(
  logo: string | undefined
): string | undefined {
  return normalizeOptionalPublicAssetUrl(logo);
}

export function normalizeClinicSlug(slug: string): string {
  return slug.trim().toLowerCase();
}

export async function findClinicBySlug(ctx: ReadCtx, slug: string) {
  return await ctx.db
    .query('clinics')
    .withIndex('by_slug', (q) => q.eq('slug', slug))
    .unique();
}

export async function requireClinic(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>
): Promise<Doc<'clinics'>> {
  const clinic = await ctx.db.get(clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }

  return clinic;
}

export async function patchActiveClinicSelection(
  ctx: MutationCtx,
  userId: Id<'users'>,
  clinicId: Id<'clinics'> | undefined
): Promise<void> {
  const sessionId = await getAuthSessionId(ctx);
  const session = sessionId ? await ctx.db.get(sessionId) : null;
  if (session?.impersonatedByUserId) {
    await ctx.db.patch(session._id, { impersonatedActiveClinicId: clinicId });

    return;
  }

  await ctx.db.patch(userId, { activeClinicId: clinicId });
}

export function toClinicProfileSnapshot(
  clinic: Doc<'clinics'>,
  roleName: string | null
) {
  return {
    id: clinic._id,
    name: clinic.name,
    slug: clinic.slug,
    logo: clinic.logo ?? null,
    role: roleName
  };
}

export async function loadActiveClinicSummary(
  ctx: ReadCtx,
  clinic: Doc<'clinics'>,
  roleName: string | null
) {
  const branches = await listActiveClinicBranches(ctx, clinic._id);

  return {
    ...toClinicProfileSnapshot(clinic, roleName),
    branchesCount: branches.length
  };
}

export async function loadActiveClinicForUser(
  ctx: ReadCtx,
  userId: Id<'users'>,
  activeClinicId: Id<'clinics'> | undefined
) {
  if (!activeClinicId) {
    return null;
  }

  const [clinic, memberCtx] = await Promise.all([
    ctx.db.get(activeClinicId),
    loadMemberContext(ctx, userId, activeClinicId)
  ]);

  if (!clinic || !memberCtx) {
    return null;
  }

  return loadActiveClinicSummary(ctx, clinic, memberCtx.roleName);
}

export async function activateClinicForUser(
  ctx: MutationCtx,
  userId: Id<'users'>,
  clinic: Doc<'clinics'>,
  roleName: string | null
) {
  await patchActiveClinicSelection(ctx, userId, clinic._id);

  return {
    clinicId: clinic._id,
    activeClinic: await loadActiveClinicSummary(ctx, clinic, roleName)
  };
}

export async function checkClinicSlugAvailability(ctx: ReadCtx, slug: string) {
  const normalizedSlug = normalizeClinicSlug(slug);
  if (normalizedSlug.length === 0) {
    return { available: false, slug: normalizedSlug };
  }

  const existing = await findClinicBySlug(ctx, normalizedSlug);

  return {
    available: existing === null,
    slug: normalizedSlug
  };
}

export async function createClinicForUser(
  ctx: MutationCtx,
  user: Doc<'users'>,
  args: { name: string; slug: string; logo?: string }
) {
  assertEmailVerified(user);
  await ensureRbacSeeded(ctx);

  if (await findClinicBySlug(ctx, args.slug)) {
    throw new AppError(ERROR_CODES.CLINIC_SLUG_TAKEN);
  }

  const ownerRoleId = await getSystemRoleIdByName(ctx, SYSTEM_ROLES.OWNER);
  const timestamp = now();
  const logo = normalizeOptionalClinicLogo(args.logo);

  const clinicId = await ctx.db.insert('clinics', {
    name: args.name,
    slug: args.slug,
    logo,
    currency: DEFAULT_CURRENCY,
    ownerId: user._id,
    nextInvoiceNumber: 1,
    createdAt: timestamp,
    updatedAt: timestamp
  });

  const ownerMemberId = await ctx.db.insert('clinicMembers', {
    userId: user._id,
    clinicId,
    roleId: ownerRoleId,
    status: 'active',
    joinedAt: timestamp
  });
  await refreshStaffMemberSearchText(ctx, ownerMemberId);

  await insertDefaultDentistForMember(ctx, {
    memberId: ownerMemberId,
    commissionRate: DEFAULT_OWNER_DENTIST_COMMISSION_RATE,
    at: timestamp
  });

  await insertDefaultMainBranch(ctx, {
    clinicId,
    clinicName: args.name,
    timestamp
  });

  await grantClinicPlanTrialIfAvailable(ctx, {
    clinicId,
    accountUserId: user._id,
    plan: DEFAULT_STARTER_TRIAL_PLAN,
    source: 'system_trial'
  });

  const clinic = await requireClinic(ctx, clinicId);

  return activateClinicForUser(ctx, user._id, clinic, SYSTEM_ROLES.OWNER);
}

export async function listClinicsForSelection(
  ctx: ReadCtx,
  userId: Id<'users'>,
  activeClinicId: Id<'clinics'> | undefined,
  currentTimestamp: number
) {
  const memberships = await ctx.db
    .query('clinicMembers')
    .withIndex('by_user', (q) => q.eq('userId', userId))
    .collect();

  const results = await Promise.all(
    memberships
      .filter((membership) => membership.deletedAt === undefined)
      .map(async (membership) => {
        const [clinic, role] = await Promise.all([
          ctx.db.get(membership.clinicId),
          ctx.db.get(membership.roleId)
        ]);

        if (!clinic) {
          return null;
        }

        const status = getMemberStatus(membership);
        const subscriptionInfo = await buildClinicSubscriptionInfo(
          ctx,
          clinic,
          currentTimestamp
        );

        return {
          id: clinic._id,
          memberId: membership._id,
          name: clinic.name,
          slug: clinic.slug,
          logo: clinic.logo ?? null,
          role: role?.name ?? null,
          status,
          isActive: status === 'active' && activeClinicId === clinic._id,
          hasAccess: subscriptionInfo.hasAccess,
          isTrialExpired: subscriptionInfo.isTrialExpired
        };
      })
  );

  return results
    .filter(isDefined)
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function leaveClinicMembership(
  ctx: MutationCtx,
  args: {
    userId: Id<'users'>;
    clinicId: Id<'clinics'>;
    activeClinicId: Id<'clinics'> | undefined;
  }
) {
  const membership = await loadMember(ctx, args.userId, args.clinicId);
  if (!membership || !isActiveMember(membership)) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }

  const role = await ctx.db.get(membership.roleId);
  if (role?.name === SYSTEM_ROLES.OWNER) {
    throw new AppError(ERROR_CODES.CANNOT_LEAVE_AS_OWNER);
  }

  const timestamp = now();
  await ctx.db.patch(membership._id, { deletedAt: timestamp });

  const dentist = await findDentistByMember(ctx, membership._id);
  if (dentist) {
    await ctx.db.patch(dentist._id, {
      deletedAt: timestamp,
      updatedAt: timestamp
    });
  }

  if (args.activeClinicId === args.clinicId) {
    await patchActiveClinicSelection(ctx, args.userId, undefined);
  }

  return {
    clinicId: args.clinicId,
    memberId: membership._id
  };
}

async function transferClinicOwnership(
  ctx: MutationCtx,
  args: {
    clinicId: Id<'clinics'>;
    currentOwnerId: Id<'users'>;
    newOwnerId: Id<'users'>;
  }
): Promise<void> {
  if (args.currentOwnerId === args.newOwnerId) {
    throw new AppError(ERROR_CODES.CANNOT_TRANSFER_TO_SELF);
  }

  const clinic = await ctx.db.get(args.clinicId);
  if (!clinic) {
    throw new AppError(ERROR_CODES.CLINIC_NOT_FOUND);
  }
  if (clinic.ownerId !== args.currentOwnerId) {
    throw new AppError(ERROR_CODES.INSUFFICIENT_PERMISSIONS);
  }

  const [currentOwnerMember, newOwnerMember, ownerRoleId, adminRoleId] =
    await Promise.all([
      loadMember(ctx, args.currentOwnerId, args.clinicId),
      loadMember(ctx, args.newOwnerId, args.clinicId),
      getSystemRoleIdByName(ctx, SYSTEM_ROLES.OWNER),
      getSystemRoleIdByName(ctx, SYSTEM_ROLES.ADMIN)
    ]);

  if (!currentOwnerMember || !isActiveMember(currentOwnerMember)) {
    throw new AppError(ERROR_CODES.NOT_A_CLINIC_MEMBER);
  }
  if (!newOwnerMember || !isActiveMember(newOwnerMember)) {
    throw new AppError(ERROR_CODES.CLINIC_MEMBER_NOT_FOUND);
  }

  const updatedAt = now();
  await ctx.db.patch(args.clinicId, { ownerId: args.newOwnerId, updatedAt });

  if (newOwnerMember.roleId !== ownerRoleId) {
    await ctx.db.patch(newOwnerMember._id, { roleId: ownerRoleId });
  }
  if (currentOwnerMember.roleId === ownerRoleId) {
    await ctx.db.patch(currentOwnerMember._id, { roleId: adminRoleId });
  }
}

export async function transferOwnedClinicWithPassword(
  ctx: MutationCtx,
  args: {
    clinicId: Id<'clinics'>;
    currentOwner: Pick<Doc<'users'>, '_id' | 'email'>;
    newOwnerId: Id<'users'>;
    password: string;
  }
) {
  await verifyUserPassword(
    ctx as unknown as GenericActionCtx<GenericDataModel>,
    args.currentOwner,
    args.password
  );

  await transferClinicOwnership(ctx, {
    clinicId: args.clinicId,
    currentOwnerId: args.currentOwner._id,
    newOwnerId: args.newOwnerId
  });

  return { success: true as const };
}
