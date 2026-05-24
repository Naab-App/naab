import { DEFAULT_TREATMENT_SCOPE } from '@naab/shared/clinical';
import type { Doc, Id } from '../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../_generated/server';
import {
  ensureInvoice,
  getInvoiceByTreatmentPlan,
  getInvoiceByVisit,
  transferVisitInvoiceToTreatmentPlan
} from './billing/invoices';
import { recomputeInvoice, recomputePatient } from './billing/recompute';
import { listLiveVisitsForPlan } from './clinical/common';

type ReadCtx = Pick<QueryCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;

export const DEFAULT_MIGRATION_SAMPLE_LIMIT = 20;

export interface TreatmentPlanMigrationCounts {
  treatmentsMissingScope: number;
  visitToothTreatmentsMissingScope: number;
  visitToothTreatmentsMissingToothNumbers: number;
  livePlansMissingInvoice: number;
  planVisitsWithLeftoverVisitInvoice: number;
  repairablePlanVisitsWithLeftoverVisitInvoice: number;
  invoicesWithInvalidOwnership: number;
  plansWithDuplicateInvoiceConflict: number;
}

export interface TreatmentPlanMigrationSamples {
  treatmentsMissingScope: Id<'treatments'>[];
  visitToothTreatmentsMissingScope: Id<'visitToothTreatments'>[];
  visitToothTreatmentsMissingToothNumbers: Id<'visitToothTreatments'>[];
  livePlansMissingInvoice: Id<'treatmentPlans'>[];
  planVisitsWithLeftoverVisitInvoice: Id<'visits'>[];
  invoicesWithInvalidOwnership: Id<'invoices'>[];
  plansWithDuplicateInvoiceConflict: Id<'treatmentPlans'>[];
}

export interface TreatmentPlanMigrationAuditResult {
  counts: TreatmentPlanMigrationCounts;
  samples: TreatmentPlanMigrationSamples;
  blockerCount: number;
  repairableCount: number;
}

export interface TreatmentPlanMigrationRepairResult {
  treatmentsScopeUpdated: number;
  visitLinesScopeUpdated: number;
  planInvoicesCreated: number;
  visitInvoicesTransferred: number;
  invoicesRecomputed: number;
  patientsRecomputed: number;
  remainingBlockers: TreatmentPlanMigrationCounts;
}

function pushSample<T>(samples: T[], value: T, limit: number) {
  if (samples.length < limit) {
    samples.push(value);
  }
}

function isLiveRow(row: { deletedAt?: number }) {
  return row.deletedAt === undefined;
}

function hasInvalidInvoiceOwnership(
  invoice: Pick<Doc<'invoices'>, 'visitId' | 'treatmentPlanId'>
) {
  const hasVisit = invoice.visitId !== undefined;
  const hasPlan = invoice.treatmentPlanId !== undefined;

  return hasVisit === hasPlan;
}

function matchesClinicFilter(
  clinicId: Id<'clinics'> | undefined,
  rowClinicId: Id<'clinics'>
) {
  return clinicId === undefined || clinicId === rowClinicId;
}

export async function auditTreatmentPlanMigration(
  ctx: ReadCtx,
  options?: { clinicId?: Id<'clinics'>; sampleLimit?: number }
): Promise<TreatmentPlanMigrationAuditResult> {
  const sampleLimit = options?.sampleLimit ?? DEFAULT_MIGRATION_SAMPLE_LIMIT;
  const clinicId = options?.clinicId;

  const counts: TreatmentPlanMigrationCounts = {
    treatmentsMissingScope: 0,
    visitToothTreatmentsMissingScope: 0,
    visitToothTreatmentsMissingToothNumbers: 0,
    livePlansMissingInvoice: 0,
    planVisitsWithLeftoverVisitInvoice: 0,
    repairablePlanVisitsWithLeftoverVisitInvoice: 0,
    invoicesWithInvalidOwnership: 0,
    plansWithDuplicateInvoiceConflict: 0
  };
  const samples: TreatmentPlanMigrationSamples = {
    treatmentsMissingScope: [],
    visitToothTreatmentsMissingScope: [],
    visitToothTreatmentsMissingToothNumbers: [],
    livePlansMissingInvoice: [],
    planVisitsWithLeftoverVisitInvoice: [],
    invoicesWithInvalidOwnership: [],
    plansWithDuplicateInvoiceConflict: []
  };

  for (const treatment of await ctx.db.query('treatments').collect()) {
    if (!matchesClinicFilter(clinicId, treatment.clinicId)) {
      continue;
    }
    if (!isLiveRow(treatment) || treatment.scope !== undefined) {
      continue;
    }

    counts.treatmentsMissingScope += 1;
    pushSample(samples.treatmentsMissingScope, treatment._id, sampleLimit);
  }

  for (const row of await ctx.db.query('visitToothTreatments').collect()) {
    if (!matchesClinicFilter(clinicId, row.clinicId)) {
      continue;
    }

    if (row.scope === undefined) {
      counts.visitToothTreatmentsMissingScope += 1;
      pushSample(
        samples.visitToothTreatmentsMissingScope,
        row._id,
        sampleLimit
      );
    }
    if (row.toothNumbers === undefined) {
      counts.visitToothTreatmentsMissingToothNumbers += 1;
      pushSample(
        samples.visitToothTreatmentsMissingToothNumbers,
        row._id,
        sampleLimit
      );
    }
  }

  for (const invoice of await ctx.db.query('invoices').collect()) {
    if (!matchesClinicFilter(clinicId, invoice.clinicId)) {
      continue;
    }
    if (!isLiveRow(invoice) || !hasInvalidInvoiceOwnership(invoice)) {
      continue;
    }

    counts.invoicesWithInvalidOwnership += 1;
    pushSample(samples.invoicesWithInvalidOwnership, invoice._id, sampleLimit);
  }

  for (const plan of await ctx.db.query('treatmentPlans').collect()) {
    if (!matchesClinicFilter(clinicId, plan.clinicId)) {
      continue;
    }
    if (!isLiveRow(plan)) {
      continue;
    }

    const planInvoice = await getInvoiceByTreatmentPlan(ctx, plan._id);
    const liveVisits = await listLiveVisitsForPlan(ctx, plan._id);
    let leftoverVisitInvoiceCount = 0;

    for (const visit of liveVisits) {
      const visitInvoice = await getInvoiceByVisit(ctx, visit._id);
      if (!visitInvoice) {
        continue;
      }

      leftoverVisitInvoiceCount += 1;
      counts.planVisitsWithLeftoverVisitInvoice += 1;
      pushSample(
        samples.planVisitsWithLeftoverVisitInvoice,
        visit._id,
        sampleLimit
      );
    }

    if (!planInvoice) {
      counts.livePlansMissingInvoice += 1;
      pushSample(samples.livePlansMissingInvoice, plan._id, sampleLimit);
      counts.repairablePlanVisitsWithLeftoverVisitInvoice +=
        leftoverVisitInvoiceCount;
    } else if (leftoverVisitInvoiceCount > 0) {
      counts.plansWithDuplicateInvoiceConflict += 1;
      pushSample(
        samples.plansWithDuplicateInvoiceConflict,
        plan._id,
        sampleLimit
      );
    }
  }

  const blockerCount =
    counts.invoicesWithInvalidOwnership +
    counts.plansWithDuplicateInvoiceConflict;
  const repairableCount =
    counts.treatmentsMissingScope +
    counts.visitToothTreatmentsMissingScope +
    counts.visitToothTreatmentsMissingToothNumbers +
    counts.livePlansMissingInvoice +
    counts.repairablePlanVisitsWithLeftoverVisitInvoice;

  return {
    counts,
    samples,
    blockerCount,
    repairableCount
  };
}

async function backfillTreatmentScopeRows(
  ctx: WriteCtx,
  clinicId?: Id<'clinics'>
) {
  let updated = 0;

  for (const treatment of await ctx.db.query('treatments').collect()) {
    if (!matchesClinicFilter(clinicId, treatment.clinicId)) {
      continue;
    }
    if (!isLiveRow(treatment) || treatment.scope !== undefined) {
      continue;
    }

    await ctx.db.patch(treatment._id, { scope: DEFAULT_TREATMENT_SCOPE });
    updated += 1;
  }

  return updated;
}

async function backfillVisitToothTreatmentScopeRows(
  ctx: WriteCtx,
  clinicId?: Id<'clinics'>
) {
  let updated = 0;

  for (const row of await ctx.db.query('visitToothTreatments').collect()) {
    if (!matchesClinicFilter(clinicId, row.clinicId)) {
      continue;
    }

    const needsToothNumbers = row.toothNumbers === undefined;
    const needsScope = row.scope === undefined;
    if (!needsToothNumbers && !needsScope) {
      continue;
    }

    await ctx.db.patch(row._id, {
      ...(needsToothNumbers ? { toothNumbers: [row.toothNumber] } : {}),
      ...(needsScope ? { scope: DEFAULT_TREATMENT_SCOPE } : {})
    });
    updated += 1;
  }

  return updated;
}

async function repairMissingPlanInvoices(
  ctx: WriteCtx,
  clinicId?: Id<'clinics'>
) {
  let created = 0;
  const recomputedInvoiceIds = new Set<Id<'invoices'>>();
  const recomputedPatientIds = new Set<Id<'patients'>>();

  for (const plan of await ctx.db.query('treatmentPlans').collect()) {
    if (!matchesClinicFilter(clinicId, plan.clinicId)) {
      continue;
    }
    if (!isLiveRow(plan)) {
      continue;
    }

    const existingPlanInvoice = await getInvoiceByTreatmentPlan(ctx, plan._id);
    if (existingPlanInvoice) {
      continue;
    }

    const invoiceId = await ensureInvoice(ctx, plan.clinicId, {
      treatmentPlanId: plan._id
    });
    await recomputeInvoice(ctx, plan.clinicId, invoiceId);
    created += 1;
    recomputedInvoiceIds.add(invoiceId);
    recomputedPatientIds.add(plan.patientId);
  }

  return {
    created,
    recomputedInvoiceIds,
    recomputedPatientIds
  };
}

async function repairUnambiguousVisitInvoices(
  ctx: WriteCtx,
  clinicId?: Id<'clinics'>
) {
  let transferred = 0;
  const recomputedInvoiceIds = new Set<Id<'invoices'>>();
  const recomputedPatientIds = new Set<Id<'patients'>>();

  for (const plan of await ctx.db.query('treatmentPlans').collect()) {
    if (!matchesClinicFilter(clinicId, plan.clinicId)) {
      continue;
    }
    if (!isLiveRow(plan)) {
      continue;
    }

    const planInvoice = await getInvoiceByTreatmentPlan(ctx, plan._id);
    if (planInvoice) {
      continue;
    }

    const liveVisits = await listLiveVisitsForPlan(ctx, plan._id);
    for (const visit of liveVisits) {
      const visitInvoice = await getInvoiceByVisit(ctx, visit._id);
      if (!visitInvoice) {
        continue;
      }

      const invoiceId = await transferVisitInvoiceToTreatmentPlan(
        ctx,
        visit,
        plan
      );
      await recomputeInvoice(ctx, plan.clinicId, invoiceId);
      transferred += 1;
      recomputedInvoiceIds.add(invoiceId);
      recomputedPatientIds.add(plan.patientId);
    }
  }

  return {
    transferred,
    recomputedInvoiceIds,
    recomputedPatientIds
  };
}

export async function repairTreatmentPlanMigration(
  ctx: WriteCtx,
  options?: { clinicId?: Id<'clinics'> }
): Promise<TreatmentPlanMigrationRepairResult> {
  const clinicId = options?.clinicId;
  const treatmentsScopeUpdated = await backfillTreatmentScopeRows(
    ctx,
    clinicId
  );
  const visitLinesScopeUpdated = await backfillVisitToothTreatmentScopeRows(
    ctx,
    clinicId
  );

  const transferredVisitInvoices = await repairUnambiguousVisitInvoices(
    ctx,
    clinicId
  );
  const missingPlanInvoices = await repairMissingPlanInvoices(ctx, clinicId);

  const recomputedInvoiceIds = new Set<Id<'invoices'>>([
    ...missingPlanInvoices.recomputedInvoiceIds,
    ...transferredVisitInvoices.recomputedInvoiceIds
  ]);
  const recomputedPatientIds = new Set<Id<'patients'>>([
    ...missingPlanInvoices.recomputedPatientIds,
    ...transferredVisitInvoices.recomputedPatientIds
  ]);

  for (const patientId of recomputedPatientIds) {
    const patient = await ctx.db.get(patientId);
    if (!patient) {
      continue;
    }
    await recomputePatient(ctx, patient.clinicId, patientId);
  }

  const remaining = await auditTreatmentPlanMigration(ctx, { clinicId });

  return {
    treatmentsScopeUpdated,
    visitLinesScopeUpdated,
    planInvoicesCreated: missingPlanInvoices.created,
    visitInvoicesTransferred: transferredVisitInvoices.transferred,
    invoicesRecomputed: recomputedInvoiceIds.size,
    patientsRecomputed: recomputedPatientIds.size,
    remainingBlockers: remaining.counts
  };
}
