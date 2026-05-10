import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import type { Doc } from '../_generated/dataModel';
import {
  calculateTrialEndTimestamp,
  DEFAULT_STARTER_TRIAL_PLAN,
  getCurrentClinicSubscription,
  mergeConsumedTrialPlans,
  type SubscriptionPlanId,
  type SubscriptionSourceId
} from '../lib/subscriptions';
import { findDentistByMember } from '../model/authz/dentist';
import { isActiveMember, loadMember } from '../model/authz/membership';
import {
  createBranchPublicId,
  insertDefaultMainBranch,
  listActiveClinicBranches
} from '../model/branches';
import { insertDefaultDentistForMember } from '../model/dentistProfile';
import {
  persistClinicSubscription,
  upsertAccountTrial
} from '../model/subscriptions';

const PAID_SUBSCRIPTION_SOURCES = new Set<SubscriptionSourceId>([
  'manual',
  'stripe',
  'admin'
]);

function shouldPreservePaidSubscription(
  subscription: Doc<'clinicSubscriptions'> | null
): boolean {
  if (!subscription || subscription.deactivatedAt !== undefined) {
    return false;
  }

  return (
    (subscription.status === 'active' || subscription.status === 'past_due') &&
    PAID_SUBSCRIPTION_SOURCES.has(subscription.source as SubscriptionSourceId)
  );
}

export const grantSuperAdminByEmail = internalMutation({
  args: {
    email: v.string()
  },
  returns: v.object({
    userId: v.id('users'),
    email: v.string(),
    wasSuperAdmin: v.boolean(),
    isSuperAdmin: v.boolean()
  }),
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const user = await ctx.db
      .query('users')
      .withIndex('email', (q) => q.eq('email', email))
      .unique();

    if (!user) {
      throw new Error(`User with email ${email} was not found.`);
    }

    const wasSuperAdmin = user.isSuperAdmin === true;

    if (!wasSuperAdmin) {
      await ctx.db.patch(user._id, {
        isSuperAdmin: true
      });
    }

    return {
      userId: user._id,
      email,
      wasSuperAdmin,
      isSuperAdmin: true
    };
  }
});

export const resetAccountTrialsForCurrentOwners = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query('clinics').collect();
    const timestamp = Date.now();
    const trialEndsAt = calculateTrialEndTimestamp(
      DEFAULT_STARTER_TRIAL_PLAN,
      timestamp
    );
    const ownerIds = new Set<Doc<'clinics'>['ownerId']>();

    for (const clinic of clinics) {
      ownerIds.add(clinic.ownerId);
    }

    for (const ownerId of ownerIds) {
      await upsertAccountTrial(ctx, {
        userId: ownerId,
        plan: DEFAULT_STARTER_TRIAL_PLAN,
        source: 'system_trial',
        startedAt: timestamp,
        endsAt: trialEndsAt
      });
    }

    let resetSubscriptions = 0;
    let preservedPaidSubscriptions = 0;

    for (const clinic of clinics) {
      const subscription = await getCurrentClinicSubscription(ctx, clinic._id);
      if (shouldPreservePaidSubscription(subscription)) {
        preservedPaidSubscriptions += 1;
        continue;
      }

      const plan = (subscription?.plan ??
        DEFAULT_STARTER_TRIAL_PLAN) as SubscriptionPlanId;

      await persistClinicSubscription(ctx, {
        clinicId: clinic._id,
        plan,
        status: 'trialing',
        source: 'system_trial',
        trialStartedAt: timestamp,
        trialEndsAt,
        trialConsumedPlans: mergeConsumedTrialPlans(
          subscription?.trialConsumedPlans as SubscriptionPlanId[] | undefined,
          plan
        )
      });
      resetSubscriptions += 1;
    }

    return {
      ownersReset: ownerIds.size,
      totalClinics: clinics.length,
      resetSubscriptions,
      preservedPaidSubscriptions
    };
  }
});


export const backfillClinicBranches = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query('clinics').collect();
    const timestamp = Date.now();

    let seeded = 0;
    let skipped = 0;

    for (const clinic of clinics) {
      const activeBranches = await listActiveClinicBranches(ctx, clinic._id);
      if (activeBranches.length > 0) {
        skipped += 1;
        continue;
      }

      await insertDefaultMainBranch(ctx, {
        clinicId: clinic._id,
        clinicName: clinic.name,
        timestamp
      });
      seeded += 1;
    }

    return {
      totalClinics: clinics.length,
      seeded,
      skipped
    };
  }
});


export const backfillBranchPublicIds = internalMutation({
  args: {},
  handler: async (ctx) => {
    const branches = await ctx.db.query('branches').collect();

    let updated = 0;
    let skipped = 0;

    for (const branch of branches) {
      if (branch.publicId) {
        skipped += 1;
        continue;
      }

      await ctx.db.patch(branch._id, {
        publicId: createBranchPublicId()
      });
      updated += 1;
    }

    return {
      totalBranches: branches.length,
      updated,
      skipped
    };
  }
});


export const backfillInvoiceNumbersAsStrings = internalMutation({
  args: {},
  handler: async (ctx) => {
    const invoices = await ctx.db.query('invoices').collect();
    const timestamp = Date.now();
    let updated = 0;

    for (const invoice of invoices) {
      if (typeof invoice.invoiceNumber === 'number') {
        await ctx.db.patch(invoice._id, {
          invoiceNumber: String(invoice.invoiceNumber),
          updatedAt: timestamp
        });
        updated += 1;
      }
    }

    return {
      totalInvoices: invoices.length,
      updated
    };
  }
});


export const backfillOwnerDentists = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query('clinics').collect();
    const timestamp = Date.now();

    let seeded = 0;
    let skippedAlreadyDentist = 0;
    let skippedNoMember = 0;
    let skippedInactiveMember = 0;

    for (const clinic of clinics) {
      const member = await loadMember(ctx, clinic.ownerId, clinic._id);
      if (!member) {
        skippedNoMember += 1;
        continue;
      }
      if (!isActiveMember(member)) {
        skippedInactiveMember += 1;
        continue;
      }
      if (await findDentistByMember(ctx, member._id)) {
        skippedAlreadyDentist += 1;
        continue;
      }

      await insertDefaultDentistForMember(ctx, {
        memberId: member._id,
        at: timestamp
      });
      seeded += 1;
    }

    return {
      totalClinics: clinics.length,
      seeded,
      skippedAlreadyDentist,
      skippedNoMember,
      skippedInactiveMember
    };
  }
});

export const normalizeInvoiceStatuses = internalMutation({
  args: {},
  handler: async (ctx) => {
    const invoices = await ctx.db.query('invoices').collect();
    const timestamp = Date.now();
    let upgradedDrafts = 0;
    let normalizedCancelled = 0;

    for (const invoice of invoices) {
      const lifecycleStatus = invoice.status as string;
      if (lifecycleStatus === 'cancelled') {
        const patch: Record<string, unknown> = {
          status: 'issued',
          updatedAt: timestamp
        };
        if (invoice.deletedAt === undefined) {
          patch.deletedAt = timestamp;
        }
        await ctx.db.patch(invoice._id, patch);
        normalizedCancelled += 1;
        continue;
      }

      if (lifecycleStatus === 'draft') {
        await ctx.db.patch(invoice._id, {
          status: 'issued',
          issuedAt: invoice.issuedAt ?? timestamp,
          updatedAt: timestamp
        });
        upgradedDrafts += 1;
      }
    }

    return {
      totalInvoices: invoices.length,
      upgradedDrafts,
      normalizedCancelled
    };
  }
});

/** Strip legacy sku/category/vendor from stockItems. Deploy and run once while schema still lists those fields as optional, then remove them from schema and deploy again. */
export const stripStockItemCatalogMetadata = internalMutation({
  args: {},
  handler: async (ctx) => {
    const items = await ctx.db.query('stockItems').collect();
    let updated = 0;

    for (const item of items) {
      await ctx.db.replace(item._id, {
        clinicId: item.clinicId,
        name: item.name,
        unit: item.unit,
        description: item.description,
        imageStorageId: item.imageStorageId,
        isActive: item.isActive,
        lowStockThreshold: item.lowStockThreshold,
        assetValue: item.assetValue,
        deletedAt: item.deletedAt,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt
      });
      updated += 1;
    }

    return { total: items.length, updated };
  }
});
