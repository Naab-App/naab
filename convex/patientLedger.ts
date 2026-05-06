import { paginationOptsValidator } from 'convex/server';
import { v } from 'convex/values';
import { clinicQuery, requireClinicPermission } from './functions';
import { PERMISSIONS } from './lib/rbac/constants';
import { requireAccessiblePatient } from './model/authz/patients';

export const listForPatient = clinicQuery({
  args: {
    patientId: v.id('patients')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    await requireAccessiblePatient(ctx, args.patientId);
    return await ctx.db
      .query('patientLedger')
      .withIndex('by_patient_and_created_at', (q) => q.eq('patientId', args.patientId))
      .collect();
  }
});

export const listPageForPatient = clinicQuery({
  args: {
    patientId: v.id('patients'),
    paginationOpts: paginationOptsValidator
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    await requireAccessiblePatient(ctx, args.patientId);
    return await ctx.db
      .query('patientLedger')
      .withIndex('by_patient_and_created_at', (q) => q.eq('patientId', args.patientId))
      .order('desc')
      .paginate(args.paginationOpts);
  }
});
