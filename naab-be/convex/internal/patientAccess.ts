import { v } from 'convex/values';
import { internalMutation } from '../_generated/server';
import {
  collectAccessPairs,
  deletePatientAccessRowsForClinic,
  replacePatientAccessState
} from '../model/authz/patientAccess';

export const rebuildClinic = internalMutation({
  args: {
    clinicId: v.id('clinics')
  },
  handler: async (ctx, args) => {
    const deletedRows = await deletePatientAccessRowsForClinic(
      ctx,
      args.clinicId
    );
    const [patients, visits, treatmentPlans] = await Promise.all([
      ctx.db
        .query('patients')
        .withIndex('by_clinic', (q) => q.eq('clinicId', args.clinicId))
        .collect(),
      ctx.db
        .query('visits')
        .withIndex('by_clinic', (q) => q.eq('clinicId', args.clinicId))
        .collect(),
      ctx.db
        .query('treatmentPlans')
        .withIndex('by_clinic', (q) => q.eq('clinicId', args.clinicId))
        .collect()
    ]);
    const pairs = collectAccessPairs({ patients, visits, treatmentPlans });
    const timestamp = Date.now();

    await Promise.all(
      pairs.map((pair) =>
        ctx.db.insert('dentistPatientAccess', {
          clinicId: args.clinicId,
          dentistId: pair.dentistId,
          patientId: pair.patientId,
          createdAt: timestamp,
          updatedAt: timestamp
        })
      )
    );
    await replacePatientAccessState(ctx, args.clinicId);

    return {
      deletedRows,
      insertedRows: pairs.length,
      patients: patients.length,
      visits: visits.length,
      treatmentPlans: treatmentPlans.length
    };
  }
});
