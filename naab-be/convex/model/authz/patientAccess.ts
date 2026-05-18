import type { Doc, Id } from '../../_generated/dataModel';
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

async function getAccessRow(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  dentistId: Id<'dentists'>,
  patientId: Id<'patients'>
) {
  return await ctx.db
    .query('dentistPatientAccess')
    .withIndex('by_clinic_dentist_patient', (q) =>
      q
        .eq('clinicId', clinicId)
        .eq('dentistId', dentistId)
        .eq('patientId', patientId)
    )
    .first();
}

async function shouldDentistAccessPatient(
  ctx: ReadCtx,
  clinicId: Id<'clinics'>,
  dentistId: Id<'dentists'>,
  patientId: Id<'patients'>
): Promise<boolean> {
  const patient = await ctx.db.get(patientId);
  if (
    !patient ||
    patient.clinicId !== clinicId ||
    patient.deletedAt !== undefined
  ) {
    return false;
  }
  if (patient.primaryDentistId === dentistId) {
    return true;
  }

  const [visit, plan] = await Promise.all([
    ctx.db
      .query('visits')
      .withIndex('by_patient', (q) => q.eq('patientId', patientId))
      .filter((q) =>
        q.and(
          q.eq(q.field('clinicId'), clinicId),
          q.eq(q.field('dentistId'), dentistId),
          q.eq(q.field('deletedAt'), undefined)
        )
      )
      .first(),
    ctx.db
      .query('treatmentPlans')
      .withIndex('by_patient', (q) => q.eq('patientId', patientId))
      .filter((q) =>
        q.and(
          q.eq(q.field('clinicId'), clinicId),
          q.eq(q.field('dentistId'), dentistId),
          q.eq(q.field('deletedAt'), undefined)
        )
      )
      .first()
  ]);

  return visit !== null || plan !== null;
}

export async function syncDentistPatientAccess(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  dentistId: Id<'dentists'>,
  patientId: Id<'patients'>
): Promise<void> {
  const [shouldExist, existing] = await Promise.all([
    shouldDentistAccessPatient(ctx, clinicId, dentistId, patientId),
    getAccessRow(ctx, clinicId, dentistId, patientId)
  ]);
  const timestamp = Date.now();

  if (shouldExist) {
    if (existing) {
      await ctx.db.patch(existing._id, { updatedAt: timestamp });
      return;
    }

    await ctx.db.insert('dentistPatientAccess', {
      clinicId,
      dentistId,
      patientId,
      createdAt: timestamp,
      updatedAt: timestamp
    });
    return;
  }

  if (existing) {
    await ctx.db.delete(existing._id);
  }
}

export async function syncPatientAccess(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>,
  extraDentistIds: Iterable<Id<'dentists'>> = []
): Promise<void> {
  const tracker = createPerfTracker('authz.syncPatientAccess');
  let visitCount = 0;
  let planCount = 0;
  let existingAccessRowCount = 0;
  let dentistCount = 0;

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
    visitCount = visits.length;
    planCount = plans.length;
    existingAccessRowCount = existingRows.length;
    const dentistIds = new Set<Id<'dentists'>>(extraDentistIds);

    if (patient?.clinicId === clinicId && patient.primaryDentistId) {
      dentistIds.add(patient.primaryDentistId);
    }
    for (const visit of visits) {
      if (visit.clinicId === clinicId) {
        dentistIds.add(visit.dentistId);
      }
    }
    for (const plan of plans) {
      if (plan.clinicId === clinicId) {
        dentistIds.add(plan.dentistId);
      }
    }
    for (const row of existingRows) {
      if (row.clinicId === clinicId) {
        dentistIds.add(row.dentistId);
      }
    }
    dentistCount = dentistIds.size;

    await tracker.measure('syncDentistPatientAccessRows', () =>
      Promise.all(
        Array.from(dentistIds).map((dentistId) =>
          syncDentistPatientAccess(ctx, clinicId, dentistId, patientId)
        )
      )
    );
  } finally {
    tracker.finish({
      visitCount,
      planCount,
      existingAccessRowCount,
      dentistCount
    });
  }
}

export async function deletePatientAccessRowsForClinic(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>
): Promise<number> {
  const rows = await ctx.db
    .query('dentistPatientAccess')
    .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
    .collect();
  await Promise.all(rows.map((row) => ctx.db.delete(row._id)));

  return rows.length;
}

export async function replacePatientAccessState(
  ctx: WriteCtx,
  clinicId: Id<'clinics'>
): Promise<void> {
  const existingStates = await ctx.db
    .query('patientAccessStates')
    .withIndex('by_clinic', (q) => q.eq('clinicId', clinicId))
    .collect();
  await Promise.all(existingStates.map((state) => ctx.db.delete(state._id)));

  const timestamp = Date.now();
  await ctx.db.insert('patientAccessStates', {
    clinicId,
    rebuiltAt: timestamp,
    updatedAt: timestamp
  });
}

export function collectAccessPairs(params: {
  patients: Doc<'patients'>[];
  visits: Doc<'visits'>[];
  treatmentPlans: Doc<'treatmentPlans'>[];
}) {
  const pairs = new Map<Id<'dentists'>, Set<Id<'patients'>>>();
  const addPair = (dentistId: Id<'dentists'>, patientId: Id<'patients'>) => {
    const patients = pairs.get(dentistId) ?? new Set<Id<'patients'>>();
    patients.add(patientId);
    pairs.set(dentistId, patients);
  };
  const livePatientIds = new Set(
    params.patients
      .filter((patient) => patient.deletedAt === undefined)
      .map((patient) => patient._id)
  );

  for (const patient of params.patients) {
    if (patient.deletedAt === undefined && patient.primaryDentistId) {
      addPair(patient.primaryDentistId, patient._id);
    }
  }
  for (const visit of params.visits) {
    if (
      visit.deletedAt === undefined &&
      livePatientIds.has(visit.patientId)
    ) {
      addPair(visit.dentistId, visit.patientId);
    }
  }
  for (const plan of params.treatmentPlans) {
    if (plan.deletedAt === undefined && livePatientIds.has(plan.patientId)) {
      addPair(plan.dentistId, plan.patientId);
    }
  }

  return Array.from(pairs.entries()).flatMap(([dentistId, patientIds]) =>
    Array.from(patientIds).map((patientId) => ({ dentistId, patientId }))
  );
}
