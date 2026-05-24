import { v } from 'convex/values';
import { clinicMutation, clinicQuery, requireClinicPermission } from './functions';
import { PERMISSIONS } from './lib/rbac/constants';
import {
  assignPatientAllergy,
  listPatientAllergies,
  setPatientAllergiesForPatient,
  unassignPatientAllergy
} from './model/patientAllergies';

export type { PatientAllergyDTO } from './model/patientAllergies';

export const listForPatient = clinicQuery({
  args: {
    patientId: v.id('patients')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_READ);
    return listPatientAllergies(ctx, args.patientId);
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
    return assignPatientAllergy(ctx, args);
  }
});

export const setForPatient = clinicMutation({
  args: {
    patientId: v.id('patients'),
    allergyIds: v.array(v.id('allergies'))
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    return setPatientAllergiesForPatient(ctx, args);
  }
});

export const unassign = clinicMutation({
  args: {
    patientId: v.id('patients'),
    allergyId: v.id('allergies')
  },
  handler: async (ctx, args) => {
    requireClinicPermission(ctx, PERMISSIONS.PATIENTS_UPDATE);
    return unassignPatientAllergy(ctx, args);
  }
});
