import { selectNextFamilyHeadPatientId } from '@naab/shared/family-head';
import type { Id } from '../../_generated/dataModel';
import type { MutationCtx } from '../../_generated/server';
import { now } from '../clinical/common';
import { recomputePatient } from '../billing/recompute';
import { requirePatient } from '../clinical/records';
import { syncPatientAccess } from '../authz/patientAccess';
import { cascadeDeleteTreatmentPlan } from './treatmentPlans';
import { cascadeDeleteVisit } from './visits';

export async function cascadeDeletePatient(
  ctx: Pick<MutationCtx, 'db'>,
  clinicId: Id<'clinics'>,
  patientId: Id<'patients'>,
  userId: Id<'users'>
) {
  const patient = await requirePatient(ctx, clinicId, patientId);
  const timestamp = now();
  const [plans, visits, prescriptions, attachments, allergies] = await Promise.all([
    ctx.db.query('treatmentPlans').withIndex('by_patient', (q) => q.eq('patientId', patient._id)).collect(),
    ctx.db.query('visits').withIndex('by_patient', (q) => q.eq('patientId', patient._id)).collect(),
    ctx.db.query('prescriptions').withIndex('by_patient', (q) => q.eq('patientId', patient._id)).collect(),
    ctx.db.query('patientAttachments').withIndex('by_patient', (q) => q.eq('patientId', patient._id)).collect(),
    ctx.db.query('patientAllergies').withIndex('by_patient', (q) => q.eq('patientId', patient._id)).collect()
  ]);

  for (const plan of plans) {
    if (plan.deletedAt === undefined) {
      await cascadeDeleteTreatmentPlan(ctx, clinicId, plan._id, userId);
    }
  }

  for (const visit of visits) {
    if (visit.deletedAt === undefined) {
      await cascadeDeleteVisit(ctx, clinicId, visit._id, userId);
    }
  }

  await Promise.all([
    ...prescriptions
      .filter((row) => row.deletedAt === undefined)
      .map((row) => ctx.db.patch(row._id, { deletedAt: timestamp, updatedAt: timestamp })),
    ...attachments
      .filter((row) => row.deletedAt === undefined)
      .map((row) => ctx.db.patch(row._id, { deletedAt: timestamp, updatedAt: timestamp })),
    ...allergies
      .filter((row) => row.deletedAt === undefined)
      .map((row) => ctx.db.patch(row._id, { deletedAt: timestamp, updatedAt: timestamp }))
  ]);

  
  
  
  
  
  await recomputePatient(ctx, clinicId, patient._id);

  if (patient.familyId) {
    const family = await ctx.db.get(patient.familyId);
    if (family?.headPatientId === patient._id) {
      const members = await ctx.db
        .query('patients')
        .withIndex('by_family', (q) => q.eq('familyId', family._id))
        .collect();
      const selectedHeadPatientId = selectNextFamilyHeadPatientId(
        members
          .filter(
            (member) =>
              member.deletedAt === undefined && member._id !== patient._id
          )
          .map((member) => ({
            id: member._id,
            fullName: member.fullName
          }))
      );
      const nextHeadPatientId = selectedHeadPatientId
        ? (selectedHeadPatientId as Id<'patients'>)
        : undefined;

      await ctx.db.patch(family._id, {
        headPatientId: nextHeadPatientId,
        updatedAt: timestamp
      });
    }
  }

  await ctx.db.patch(patient._id, {
    deletedAt: timestamp,
    updatedAt: timestamp
  });
  await syncPatientAccess(ctx, clinicId, patient._id, [
    ...(patient.primaryDentistId ? [patient.primaryDentistId] : [])
  ]);
}
