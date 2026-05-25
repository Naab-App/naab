import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import {
  calculateTrialEndTimestamp,
  DEFAULT_STARTER_TRIAL_PLAN,
  getCurrentClinicSubscription,
  mergeConsumedTrialPlans,
  type SubscriptionPlanId,
  type SubscriptionSourceId,
} from "../lib/subscriptions";
import { DEFAULT_TREATMENT_SCOPE } from "@naab/shared/clinical";
import { SYSTEM_ROLES } from "../lib/rbac/constants";
import { findDentistByMember } from "../model/authz/dentist";
import { isActiveMember, loadMember } from "../model/authz/membership";
import {
  createBranchPublicId,
  insertDefaultMainBranch,
  listActiveClinicBranches,
} from "../model/branches";
import { buildExportJobSearchText } from "../model/exportSearch";
import { buildInvoiceSearchText } from "../model/billing/invoiceSearch";
import { insertDefaultDentistForMember } from "../model/dentistProfile";
import { buildPatientSearchText } from "../model/patientSearch";
import { buildSearchText } from "../model/searchText";
import { buildStaffMemberSearchText } from "../model/staffSearch";
import {
  persistClinicSubscription,
  upsertAccountTrial,
} from "../model/subscriptions";

const PAID_SUBSCRIPTION_SOURCES = new Set<SubscriptionSourceId>([
  "manual",
  "stripe",
  "admin",
]);

function shouldPreservePaidSubscription(
  subscription: Doc<"clinicSubscriptions"> | null,
): boolean {
  if (!subscription || subscription.deactivatedAt !== undefined) {
    return false;
  }

  return (
    (subscription.status === "active" || subscription.status === "past_due") &&
    PAID_SUBSCRIPTION_SOURCES.has(subscription.source as SubscriptionSourceId)
  );
}

export const grantSuperAdminByEmail = internalMutation({
  args: {
    email: v.string(),
  },
  returns: v.object({
    userId: v.id("users"),
    email: v.string(),
    wasSuperAdmin: v.boolean(),
    isSuperAdmin: v.boolean(),
  }),
  handler: async (ctx, args) => {
    const email = args.email.trim().toLowerCase();
    const user = await ctx.db
      .query("users")
      .withIndex("email", (q) => q.eq("email", email))
      .unique();

    if (!user) {
      throw new Error(`User with email ${email} was not found.`);
    }

    const wasSuperAdmin = user.isSuperAdmin === true;

    if (!wasSuperAdmin) {
      await ctx.db.patch(user._id, {
        isSuperAdmin: true,
      });
    }

    return {
      userId: user._id,
      email,
      wasSuperAdmin,
      isSuperAdmin: true,
    };
  },
});

export const resetAccountTrialsForCurrentOwners = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query("clinics").collect();
    const timestamp = Date.now();
    const trialEndsAt = calculateTrialEndTimestamp(
      DEFAULT_STARTER_TRIAL_PLAN,
      timestamp,
    );
    const ownerIds = new Set<Doc<"clinics">["ownerId"]>();

    for (const clinic of clinics) {
      ownerIds.add(clinic.ownerId);
    }

    for (const ownerId of ownerIds) {
      await upsertAccountTrial(ctx, {
        userId: ownerId,
        plan: DEFAULT_STARTER_TRIAL_PLAN,
        source: "system_trial",
        startedAt: timestamp,
        endsAt: trialEndsAt,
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
        status: "trialing",
        source: "system_trial",
        trialStartedAt: timestamp,
        trialEndsAt,
        trialConsumedPlans: mergeConsumedTrialPlans(
          subscription?.trialConsumedPlans as SubscriptionPlanId[] | undefined,
          plan,
        ),
      });
      resetSubscriptions += 1;
    }

    return {
      ownersReset: ownerIds.size,
      totalClinics: clinics.length,
      resetSubscriptions,
      preservedPaidSubscriptions,
    };
  },
});

export const backfillClinicBranches = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query("clinics").collect();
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
        timestamp,
      });
      seeded += 1;
    }

    return {
      totalClinics: clinics.length,
      seeded,
      skipped,
    };
  },
});

export const backfillBranchPublicIds = internalMutation({
  args: {},
  handler: async (ctx) => {
    const branches = await ctx.db.query("branches").collect();

    let updated = 0;
    let skipped = 0;

    for (const branch of branches) {
      if (branch.publicId) {
        skipped += 1;
        continue;
      }

      await ctx.db.patch(branch._id, {
        publicId: createBranchPublicId(),
      });
      updated += 1;
    }

    return {
      totalBranches: branches.length,
      updated,
      skipped,
    };
  },
});

export const backfillInvoiceNumbersAsStrings = internalMutation({
  args: {},
  handler: async (ctx) => {
    const invoices = await ctx.db.query("invoices").collect();
    const timestamp = Date.now();
    let updated = 0;

    for (const invoice of invoices) {
      if (typeof invoice.invoiceNumber === "number") {
        await ctx.db.patch(invoice._id, {
          invoiceNumber: String(invoice.invoiceNumber),
          updatedAt: timestamp,
        });
        updated += 1;
      }
    }

    return {
      totalInvoices: invoices.length,
      updated,
    };
  },
});

export const backfillOwnerDentists = internalMutation({
  args: {},
  handler: async (ctx) => {
    const clinics = await ctx.db.query("clinics").collect();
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
        at: timestamp,
      });
      seeded += 1;
    }

    return {
      totalClinics: clinics.length,
      seeded,
      skippedAlreadyDentist,
      skippedNoMember,
      skippedInactiveMember,
    };
  },
});

export const backfillDentistRoleProfiles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const members = await ctx.db.query("clinicMembers").collect();
    const timestamp = Date.now();

    let seeded = 0;
    let skippedAlreadyDentist = 0;
    let skippedInactiveMember = 0;
    let skippedNonDentistRole = 0;

    for (const member of members) {
      const role = await ctx.db.get(member.roleId);
      if (role?.name !== SYSTEM_ROLES.DENTIST) {
        skippedNonDentistRole += 1;
        continue;
      }
      if (member.deletedAt !== undefined || !isActiveMember(member)) {
        skippedInactiveMember += 1;
        continue;
      }
      if (await findDentistByMember(ctx, member._id)) {
        skippedAlreadyDentist += 1;
        continue;
      }

      await insertDefaultDentistForMember(ctx, {
        memberId: member._id,
        at: timestamp,
      });
      seeded += 1;
    }

    return {
      totalMembers: members.length,
      seeded,
      skippedAlreadyDentist,
      skippedInactiveMember,
      skippedNonDentistRole,
    };
  },
});

export const normalizeInvoiceStatuses = internalMutation({
  args: {},
  handler: async (ctx) => {
    const invoices = await ctx.db.query("invoices").collect();
    const timestamp = Date.now();
    let upgradedDrafts = 0;
    let normalizedCancelled = 0;

    for (const invoice of invoices) {
      const lifecycleStatus = invoice.status as string;
      if (lifecycleStatus === "cancelled") {
        const patch: Record<string, unknown> = {
          status: "issued",
          updatedAt: timestamp,
        };
        if (invoice.deletedAt === undefined) {
          patch.deletedAt = timestamp;
        }
        await ctx.db.patch(invoice._id, patch);
        normalizedCancelled += 1;
        continue;
      }

      if (lifecycleStatus === "draft") {
        await ctx.db.patch(invoice._id, {
          status: "issued",
          issuedAt: invoice.issuedAt ?? timestamp,
          updatedAt: timestamp,
        });
        upgradedDrafts += 1;
      }
    }

    return {
      totalInvoices: invoices.length,
      upgradedDrafts,
      normalizedCancelled,
    };
  },
});

export const backfillSearchTextFields = internalMutation({
  args: {},
  handler: async (ctx) => {
    const counts = {
      clinicMembers: 0,
      branches: 0,
      allergies: 0,
      treatments: 0,
      stockItems: 0,
      patients: 0,
      prescriptionTemplates: 0,
      invoices: 0,
      exportJobs: 0,
    };

    for (const member of await ctx.db.query("clinicMembers").collect()) {
      const searchText = await buildStaffMemberSearchText(ctx, member);
      if (member.searchText !== searchText) {
        await ctx.db.patch(member._id, { searchText });
        counts.clinicMembers += 1;
      }
    }

    for (const branch of await ctx.db.query("branches").collect()) {
      const searchText = buildSearchText(
        branch.name,
        branch.code,
        branch.phone,
        branch.email,
        branch.address,
        branch.city,
        branch.state,
        branch.postalCode,
        branch.country,
      );
      if (branch.searchText !== searchText) {
        await ctx.db.patch(branch._id, { searchText });
        counts.branches += 1;
      }
    }

    for (const allergy of await ctx.db.query("allergies").collect()) {
      const searchText = buildSearchText(allergy.name, allergy.description);
      if (allergy.searchText !== searchText) {
        await ctx.db.patch(allergy._id, { searchText });
        counts.allergies += 1;
      }
    }

    for (const treatment of await ctx.db.query("treatments").collect()) {
      const searchText = buildSearchText(
        treatment.name,
        treatment.code,
        treatment.description,
      );
      if (treatment.searchText !== searchText) {
        await ctx.db.patch(treatment._id, { searchText });
        counts.treatments += 1;
      }
    }

    for (const item of await ctx.db.query("stockItems").collect()) {
      const searchText = buildSearchText(
        item.name,
        item.unit,
        item.description,
      );
      if (item.searchText !== searchText) {
        await ctx.db.patch(item._id, { searchText });
        counts.stockItems += 1;
      }
    }

    for (const patient of await ctx.db.query("patients").collect()) {
      const searchText = buildPatientSearchText(patient);
      if (patient.searchText !== searchText) {
        await ctx.db.patch(patient._id, { searchText });
        counts.patients += 1;
      }
    }

    for (const template of await ctx.db
      .query("prescriptionTemplates")
      .collect()) {
      const medications = await ctx.db
        .query("prescriptionTemplateMedications")
        .withIndex("by_template", (q) => q.eq("templateId", template._id))
        .collect();
      const searchText = buildSearchText(
        template.name,
        medications.flatMap((medication) => [
          medication.drugName,
          medication.dosage,
          medication.route,
          medication.frequency,
          medication.duration,
          medication.specialInstructions,
        ]),
      );
      if (template.searchText !== searchText) {
        await ctx.db.patch(template._id, { searchText });
        counts.prescriptionTemplates += 1;
      }
    }

    for (const invoice of await ctx.db.query("invoices").collect()) {
      const searchText = await buildInvoiceSearchText(ctx, invoice);
      if (invoice.searchText !== searchText) {
        await ctx.db.patch(invoice._id, { searchText });
        counts.invoices += 1;
      }
    }

    for (const job of await ctx.db.query("exportJobs").collect()) {
      const searchText = await buildExportJobSearchText(ctx, job);
      if (job.searchText !== searchText) {
        await ctx.db.patch(job._id, { searchText });
        counts.exportJobs += 1;
      }
    }

    return counts;
  },
});

export const stripAssistantThinkingLevelFromUserPreferences = internalMutation({
  args: {},
  returns: v.object({
    scanned: v.number(),
    updated: v.number(),
  }),
  handler: async (ctx) => {
    const preferences = await ctx.db.query("userPreferences").collect();
    let updated = 0;

    for (const preference of preferences) {
      const legacyAssistantThinkingLevel = (
        preference as typeof preference & {
          assistantThinkingLevel?: string;
        }
      ).assistantThinkingLevel;

      if (legacyAssistantThinkingLevel === undefined) {
        continue;
      }

      await ctx.db.patch(preference._id, {
        assistantThinkingLevel: undefined,
      } as Record<string, undefined>);
      updated += 1;
    }

    return { scanned: preferences.length, updated };
  },
});

export const stripPatientLinkFields = internalMutation({
  args: {},
  returns: v.object({
    scanned: v.number(),
    updated: v.number(),
  }),
  handler: async (ctx) => {
    const patients = await ctx.db.query("patients").collect();
    let updated = 0;

    for (const patient of patients) {
      if (patient.linkCode === undefined && patient.linkToken === undefined) {
        continue;
      }

      await ctx.db.patch(patient._id, {
        linkCode: undefined,
        linkToken: undefined,
      });
      updated += 1;
    }

    return { scanned: patients.length, updated };
  },
});

export const stripStockItemCatalogMetadata = internalMutation({
  args: {},
  handler: async (ctx) => {
    const items = await ctx.db.query("stockItems").collect();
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
        updatedAt: item.updatedAt,
      });
      updated += 1;
    }

    return { total: items.length, updated };
  },
});

export const backfillTreatmentScope = internalMutation({
  args: {},
  handler: async (ctx) => {
    const treatments = await ctx.db.query("treatments").collect();
    let updated = 0;

    for (const treatment of treatments) {
      if (treatment.scope !== undefined) {
        continue;
      }

      await ctx.db.patch(treatment._id, { scope: DEFAULT_TREATMENT_SCOPE });
      updated += 1;
    }

    return { total: treatments.length, updated };
  },
});

export const backfillVisitToothTreatmentScope = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("visitToothTreatments").collect();
    let updated = 0;

    for (const row of rows) {
      const needsToothNumbers = row.toothNumbers === undefined;
      const needsScope = row.scope === undefined;

      if (!needsToothNumbers && !needsScope) {
        continue;
      }

      await ctx.db.patch(row._id, {
        ...(needsToothNumbers ? { toothNumbers: [row.toothNumber] } : {}),
        ...(needsScope ? { scope: DEFAULT_TREATMENT_SCOPE } : {}),
      });
      updated += 1;
    }

    return { total: rows.length, updated };
  },
});
