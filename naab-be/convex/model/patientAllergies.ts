import type { Doc, Id } from '../_generated/dataModel';
import type { ClinicMutationCtx, ClinicQueryCtx } from '../functions';
import { type AllergyDangerLevel } from '../lib/clinical';
import { AppError, ERROR_CODES } from '../lib/errors';
import { requireAccessiblePatient } from './authz/patients';
import { now } from '../lib/time';
import { requireAllergy } from './clinical/records';

type PatientAllergyCtx = ClinicQueryCtx | ClinicMutationCtx;
type ReadCtx = Pick<PatientAllergyCtx, 'db'>;

const DANGER_LEVEL_RANK: Record<AllergyDangerLevel, number> = {
  danger: 0,
  normal: 1
};

export interface PatientAllergyDTO {
  id: Id<'patientAllergies'>;
  allergyId: Id<'allergies'>;
  name: string;
  description: string | null;
  dangerLevel: AllergyDangerLevel;
}

function toPatientAllergyDTO(
  row: Doc<'patientAllergies'>,
  allergy: Doc<'allergies'>
): PatientAllergyDTO {
  return {
    allergyId: row.allergyId,
    dangerLevel: allergy.dangerLevel ?? 'normal',
    description: allergy.description ?? null,
    id: row._id,
    name: allergy.name
  };
}

async function joinPatientAllergies(
  ctx: ReadCtx,
  rows: Doc<'patientAllergies'>[]
): Promise<PatientAllergyDTO[]> {
  const hydrated = await Promise.all(
    rows.map(async (row) => {
      const allergy = await ctx.db.get(row.allergyId);

      return { allergy, row };
    })
  );

  return hydrated
    .filter(
      (entry): entry is { row: Doc<'patientAllergies'>; allergy: Doc<'allergies'> } =>
        entry.allergy !== null && entry.allergy.deletedAt === undefined
    )
    .map(({ allergy, row }) => toPatientAllergyDTO(row, allergy))
    .sort(
      (left, right) =>
        DANGER_LEVEL_RANK[left.dangerLevel] - DANGER_LEVEL_RANK[right.dangerLevel] ||
        left.name.localeCompare(right.name, undefined, { sensitivity: 'base' })
    );
}

async function listLivePatientAllergyRows(
  ctx: ReadCtx,
  patientId: Id<'patients'>
): Promise<Doc<'patientAllergies'>[]> {
  const rows = await ctx.db
    .query('patientAllergies')
    .withIndex('by_patient', (q) => q.eq('patientId', patientId))
    .collect();

  return rows.filter((row) => row.deletedAt === undefined);
}

async function getPatientAllergyLink(
  ctx: ReadCtx,
  patientId: Id<'patients'>,
  allergyId: Id<'allergies'>
) {
  return ctx.db
    .query('patientAllergies')
    .withIndex('by_patient_and_allergy', (q) =>
      q.eq('patientId', patientId).eq('allergyId', allergyId)
    )
    .unique();
}

async function validAllergyIdsForClinic(
  ctx: ClinicMutationCtx,
  allergyIds: Id<'allergies'>[]
): Promise<Set<Id<'allergies'>>> {
  const validIds = new Set<Id<'allergies'>>();
  await Promise.all(
    [...new Set(allergyIds)].map(async (allergyId) => {
      const allergy = await ctx.db.get(allergyId);
      if (
        allergy &&
        allergy.clinicId === ctx.clinicId &&
        allergy.deletedAt === undefined
      ) {
        validIds.add(allergyId);
      }
    })
  );

  return validIds;
}

export async function listPatientAllergies(
  ctx: ClinicQueryCtx,
  patientId: Id<'patients'>
) {
  await requireAccessiblePatient(ctx, patientId);
  const data = await joinPatientAllergies(
    ctx,
    await listLivePatientAllergyRows(ctx, patientId)
  );

  return { data };
}

export async function assignPatientAllergy(
  ctx: ClinicMutationCtx,
  args: {
    patientId: Id<'patients'>;
    allergyId: Id<'allergies'>;
    notes?: string;
  }
) {
  await Promise.all([
    requireAccessiblePatient(ctx, args.patientId),
    requireAllergy(ctx, ctx.clinicId, args.allergyId)
  ]);

  const existing = await getPatientAllergyLink(ctx, args.patientId, args.allergyId);
  if (existing && existing.deletedAt === undefined) {
    throw new AppError(ERROR_CODES.ALLERGY_ALREADY_ASSIGNED);
  }

  const timestamp = now();
  if (existing) {
    await ctx.db.patch(existing._id, {
      deletedAt: undefined,
      notes: args.notes,
      updatedAt: timestamp
    });

    return { patientAllergyId: existing._id };
  }

  const patientAllergyId = await ctx.db.insert('patientAllergies', {
    allergyId: args.allergyId,
    clinicId: ctx.clinicId,
    createdAt: timestamp,
    notes: args.notes,
    patientId: args.patientId,
    updatedAt: timestamp
  });

  return { patientAllergyId };
}

export async function setPatientAllergiesForPatient(
  ctx: ClinicMutationCtx,
  args: { patientId: Id<'patients'>; allergyIds: Id<'allergies'>[] }
) {
  await requireAccessiblePatient(ctx, args.patientId);

  const validAllergyIds = await validAllergyIdsForClinic(ctx, args.allergyIds);
  const existingRows = await ctx.db
    .query('patientAllergies')
    .withIndex('by_patient', (q) => q.eq('patientId', args.patientId))
    .collect();
  const timestamp = now();

  await Promise.all(
    existingRows.map(async (row) => {
      const shouldKeep = validAllergyIds.has(row.allergyId);
      if (shouldKeep && row.deletedAt !== undefined) {
        await ctx.db.patch(row._id, {
          deletedAt: undefined,
          updatedAt: timestamp
        });
      } else if (!shouldKeep && row.deletedAt === undefined) {
        await ctx.db.patch(row._id, {
          deletedAt: timestamp,
          updatedAt: timestamp
        });
      }
    })
  );

  const existingByAllergyId = new Map(
    existingRows.map((row) => [row.allergyId, row])
  );

  await Promise.all(
    [...validAllergyIds].map(async (allergyId) => {
      if (existingByAllergyId.has(allergyId)) {
        return;
      }

      await ctx.db.insert('patientAllergies', {
        allergyId,
        clinicId: ctx.clinicId,
        createdAt: timestamp,
        patientId: args.patientId,
        updatedAt: timestamp
      });
    })
  );

  return listPatientAllergies(ctx, args.patientId);
}

export async function unassignPatientAllergy(
  ctx: ClinicMutationCtx,
  args: { patientId: Id<'patients'>; allergyId: Id<'allergies'> }
) {
  await Promise.all([
    requireAccessiblePatient(ctx, args.patientId),
    requireAllergy(ctx, ctx.clinicId, args.allergyId)
  ]);

  const existing = await getPatientAllergyLink(ctx, args.patientId, args.allergyId);
  if (existing && existing.deletedAt === undefined) {
    const timestamp = now();
    await ctx.db.patch(existing._id, {
      deletedAt: timestamp,
      updatedAt: timestamp
    });
  }

  return { removed: !!existing };
}
