import { v } from 'convex/values';
import type { Doc, Id } from './_generated/dataModel';
import { clinicMutation, clinicQuery, requireClinicPermission } from './functions';
import { AppError, ERROR_CODES } from './lib/errors';
import { type AllergyDangerLevel } from './lib/clinical';
import { PERMISSIONS } from './lib/rbac/constants';
import { requireAccessiblePatient } from './model/authz/patients';
import { now } from './model/clinical/common';
import { requireAllergy } from './model/clinical/records';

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
  ctx: { db: { get: (id: Id<'allergies'>) => Promise<Doc<'allergies'> | null> } },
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
    .sort((a, b) => {
      if (a.dangerLevel !== b.dangerLevel) {
        return a.dangerLevel === 'danger' ? -1 : 1;
      }

      return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
    });
}

export const listForPatient = clinicQuery({
  args: {
    patientId: v.id('patients')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    await requireAccessiblePatient(ctx, args.patientId);

    const rows = await ctx.db
      .query('patientAllergies')
      .withIndex('by_patient', (q) => q.eq('patientId', args.patientId))
      .collect();
    const live = rows.filter((row) => row.deletedAt === undefined);
    const data = await joinPatientAllergies(ctx, live);

    return { data };
  }
});

export const assign = clinicMutation({
  args: {
    patientId: v.id('patients'),
    allergyId: v.id('allergies'),
    notes: v.optional(v.string())
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    await Promise.all([
      requireAccessiblePatient(ctx, args.patientId),
      requireAllergy(ctx, ctx.clinicId, args.allergyId)
    ]);

    const existing = await ctx.db
      .query('patientAllergies')
      .withIndex('by_patient_and_allergy', (q) =>
        q.eq('patientId', args.patientId).eq('allergyId', args.allergyId)
      )
      .unique();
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
});

export const setForPatient = clinicMutation({
  args: {
    patientId: v.id('patients'),
    allergyIds: v.array(v.id('allergies'))
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    await requireAccessiblePatient(ctx, args.patientId);

    const allergyIdSet = new Set<Id<'allergies'>>(args.allergyIds);
    const validAllergies = await Promise.all(
      args.allergyIds.map(async (allergyId) => {
        const allergy = await ctx.db.get(allergyId);
        if (!allergy || allergy.clinicId !== ctx.clinicId || allergy.deletedAt !== undefined) {
          return null;
        }

        return allergy;
      })
    );
    const validAllergyMap = new Map<Id<'allergies'>, Doc<'allergies'>>();
    validAllergies.forEach((allergy) => {
      if (allergy) {
        validAllergyMap.set(allergy._id, allergy);
      }
    });

    const existingRows = await ctx.db
      .query('patientAllergies')
      .withIndex('by_patient', (q) => q.eq('patientId', args.patientId))
      .collect();

    const timestamp = now();

    await Promise.all(
      existingRows.map(async (row) => {
        const shouldKeep =
          allergyIdSet.has(row.allergyId) && validAllergyMap.has(row.allergyId);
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
      args.allergyIds.map(async (allergyId) => {
        if (!validAllergyMap.has(allergyId)) {
          return;
        }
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

    const updatedRows = await ctx.db
      .query('patientAllergies')
      .withIndex('by_patient', (q) => q.eq('patientId', args.patientId))
      .collect();
    const live = updatedRows.filter((row) => row.deletedAt === undefined);
    const data = await joinPatientAllergies(ctx, live);

    return { data };
  }
});

export const unassign = clinicMutation({
  args: {
    patientId: v.id('patients'),
    allergyId: v.id('allergies')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    await Promise.all([
      requireAccessiblePatient(ctx, args.patientId),
      requireAllergy(ctx, ctx.clinicId, args.allergyId)
    ]);
    const existing = await ctx.db
      .query('patientAllergies')
      .withIndex('by_patient_and_allergy', (q) =>
        q.eq('patientId', args.patientId).eq('allergyId', args.allergyId)
      )
      .unique();

    if (existing && existing.deletedAt === undefined) {
      const timestamp = now();
      await ctx.db.patch(existing._id, {
        deletedAt: timestamp,
        updatedAt: timestamp
      });
    }

    return { removed: !!existing };
  }
});
