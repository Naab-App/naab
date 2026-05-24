import type { Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { createPerfTracker } from '../perf';

type ReadCtx = Pick<QueryCtx | MutationCtx, 'db'>;
type WriteCtx = Pick<MutationCtx, 'db'>;

export async function isPatientAccessTableReady(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>
): Promise<boolean> {
  const state = await ctx.db
    .query('patientAccessStates')
    .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
    .first();

  return state !== null;
}

export async function listDentistPatientAccessIds(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  dentistId: Id<'dentists'>
): Promise<Set<Id<'patients'>>> {
  const rows = await ctx.db
    .query('dentistPatientAccess')
    .withIndex('by_clinic_dentist', (q) =>
      q.eq('clinicId', clinicId).eq('dentistId', dentistId)
    )
    .collect();

  return new Set(rows.map((row) => row.patientId));
}

export async function hasDentistPatientAccess(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  dentistId: Id<'dentists'>,
  patientId: Id<'patients'>
): Promise<boolean> {
  const row = await ctx.db
    .query('dentistPatientAccess')
    .withIndex('by_clinic_dentist_patient', (q) =>
      q
        .eq('clinicId', clinicId)
        .eq('dentistId', dentistId)
        .eq('patientId', patientId)
    )
    .first();

  return row !== null;
}

export async function syncPatientAccess(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>,
  extraDentistIds: Iterable<Id<'dentists'>> = []
): Promise<void> {
  const tracker = createPerfTracker('authz.syncPatientAccess');
  let perfMeta:
    | {
        visitCount: number;
        planCount: number;
        existingAccessRowCount: number;
        dentistCount: number;
      }
    | undefined;

  try {
    const [patient, visits, plans, existingRows] = await tracker.measure(
      'loadPatientAccessInputs',
      () =>
        Promise.all([
          ctx.db.get(patientId),
          ctx.db
            .query('visits')
            .withIndex('by_patient', (q) => q.eq('patientId', patientId))
            .collect(),
          ctx.db
            .query('treatmentPlans')
            .withIndex('by_patient', (q) => q.eq('patientId', patientId))
            .collect(),
          ctx.db
            .query('dentistPatientAccess')
            .withIndex('by_patient', (q) => q.eq('patientId', patientId))
            .collect()
        ])
    );

    const clinicRows = existingRows.filter((row) => row.clinicId === clinicId);
    let dentistIds: Set<Id<'dentists'>> | null = null;
    if (
      patient !== null &&
      patient.clinicId === clinicId &&
      patient.deletedAt === undefined
    ) {
      dentistIds = new Set(extraDentistIds);
      if (patient.primaryDentistId) {
        dentistIds.add(patient.primaryDentistId);
      }
      for (const visit of visits) {
        if (visit.clinicId === clinicId && visit.deletedAt === undefined) {
          dentistIds.add(visit.dentistId);
        }
      }
      for (const plan of plans) {
        if (plan.clinicId === clinicId && plan.deletedAt === undefined) {
          dentistIds.add(plan.dentistId);
        }
      }
    }

    perfMeta = {
      visitCount: visits.length,
      planCount: plans.length,
      existingAccessRowCount: existingRows.length,
      dentistCount: dentistIds?.size ?? 0
    };

    await tracker.measure('syncDentistPatientAccessRows', async () => {
      if (dentistIds === null) {
        await Promise.all(clinicRows.map((row) => ctx.db.delete(row._id)));
        return;
      }
      const existingByDentist = new Map(
        clinicRows.map((row) => [row.dentistId, row] as const)
      );
      const timestamp = Date.now();
      const writes: Promise<unknown>[] = [];

      for (const dentistId of dentistIds) {
        if (!existingByDentist.has(dentistId)) {
          writes.push(
            ctx.db.insert('dentistPatientAccess', {
              clinicId,
              dentistId,
              patientId,
              createdAt: timestamp,
              updatedAt: timestamp
            })
          );
        }
      }
      for (const [dentistId, row] of existingByDentist) {
        if (!dentistIds.has(dentistId)) {
          writes.push(ctx.db.delete(row._id));
        }
      }

      await Promise.all(writes);
    });
  } finally {
    tracker.finish(perfMeta);
  }
}
