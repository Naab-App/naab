import type { Doc, Id } from '../../_generated/dataModel';
import type { MutationCtx, QueryCtx } from '../../_generated/server';
import { AppError, ERROR_CODES } from '../../lib/errors';
import { PERMISSIONS } from '../../lib/rbac/constants';
import {
  hasDentistPatientAccess,
  isPatientAccessTableReady,
  listDentistPatientAccessIds
} from './patientAccess';
import { hasPermissionValue } from '@naab/shared/rbac';

type ReadCtx = Pick<QueryCtx | MutationCtx, 'db'>;

export interface PatientAccessCtx extends ReadCtx {
  clinicId: Id<'clinics'>;
  userId: Id<'users'>;
  permissions: ReadonlySet<string>;
  dentistId: Id<'dentists'> | null;
}

export function canReadAllPatients(ctx: {
  permissions: ReadonlySet<string>;
}): boolean {
  return hasPermissionValue(ctx.permissions, PERMISSIONS.PATIENTS_READ_ALL);
}

export function isPatientCreatedByUser(
  patient: Doc<'patients'>,
  userId: Id<'users'>
): boolean {
  return patient.createdByUserId === userId;
}

async function getDentistPatientIdsFromRelations(
  ctx: Pick<PatientAccessCtx, 'db' | 'clinicId' | 'dentistId'>
): Promise<Set<Id<'patients'>>> {
  if (ctx.dentistId === null) {
    return new Set();
  }

  const dentistId = ctx.dentistId;

  const [visits, treatmentPlans] = await Promise.all([
    ctx.db
      .query('visits')
      .withIndex('by_dentist', (q) => q.eq('dentistId', dentistId))
      .collect(),
    ctx.db
      .query('treatmentPlans')
      .withIndex('by_dentist', (q) => q.eq('dentistId', dentistId))
      .collect(),
  ]);

  const patientIds = new Set<Id<'patients'>>();

  for (const visit of visits) {
    if (visit.clinicId === ctx.clinicId && visit.deletedAt === undefined) {
      patientIds.add(visit.patientId);
    }
  }

  for (const plan of treatmentPlans) {
    if (plan.clinicId === ctx.clinicId && plan.deletedAt === undefined) {
      patientIds.add(plan.patientId);
    }
  }

  return patientIds;
}

async function getDentistPatientIds(
  ctx: Pick<PatientAccessCtx, 'db' | 'clinicId' | 'dentistId'>
): Promise<Set<Id<'patients'>>> {
  if (ctx.dentistId === null) {
    return new Set();
  }

  if (await isPatientAccessTableReady(ctx, ctx.clinicId)) {
    return await listDentistPatientAccessIds(
      ctx,
      ctx.clinicId,
      ctx.dentistId
    );
  }

  return await getDentistPatientIdsFromRelations(ctx);
}

export async function filterAccessiblePatients<
  TPatient extends Doc<'patients'>
>(
  ctx: PatientAccessCtx,
  patients: readonly TPatient[]
): Promise<TPatient[]> {
  if (canReadAllPatients(ctx)) {
    return [...patients];
  }

  const dentistPatientIds = await getDentistPatientIds(ctx);

  return patients.filter(
    (patient) =>
      isPatientCreatedByUser(patient, ctx.userId) ||
      dentistPatientIds.has(patient._id) ||
      (ctx.dentistId !== null &&
        patient.primaryDentistId !== undefined &&
        patient.primaryDentistId === ctx.dentistId)
  );
}

export async function canAccessPatient(
  ctx: PatientAccessCtx,
  patient: Doc<'patients'>
): Promise<boolean> {
  if (patient.clinicId !== ctx.clinicId) {
    return false;
  }
  if (canReadAllPatients(ctx) || isPatientCreatedByUser(patient, ctx.userId)) {
    return true;
  }
  if (ctx.dentistId === null) {
    return false;
  }

  const accessReady = await isPatientAccessTableReady(ctx, ctx.clinicId);
  if (accessReady) {
    return await hasDentistPatientAccess(
      ctx,
      ctx.clinicId,
      ctx.dentistId,
      patient._id
    );
  }

  if (patient.primaryDentistId === ctx.dentistId) {
    return true;
  }

  const [treatmentPlans, visits] = await Promise.all([
    ctx.db
      .query('treatmentPlans')
      .withIndex('by_patient', (q) => q.eq('patientId', patient._id))
      .collect(),
    ctx.db
      .query('visits')
      .withIndex('by_patient', (q) => q.eq('patientId', patient._id))
      .collect(),
  ]);

  if (
    treatmentPlans.some(
      (plan) =>
        plan.clinicId === ctx.clinicId &&
        plan.deletedAt === undefined &&
        plan.dentistId === ctx.dentistId
    )
  ) {
    return true;
  }

  return visits.some(
    (visit) =>
      visit.clinicId === ctx.clinicId &&
      visit.deletedAt === undefined &&
      visit.dentistId === ctx.dentistId
  );
}

export async function requireAccessiblePatient(
  ctx: PatientAccessCtx,
  patientId: Id<'patients'>
): Promise<Doc<'patients'>> {
  const patient = await ctx.db.get(patientId);
  if (
    !patient ||
    patient.clinicId !== ctx.clinicId ||
    patient.deletedAt !== undefined ||
    !(await canAccessPatient(ctx, patient))
  ) {
    throw new AppError(ERROR_CODES.PATIENT_NOT_FOUND);
  }

  return patient;
}

