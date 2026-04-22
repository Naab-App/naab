import { api as convexApi } from '@/lib/convex/api';
import { convexClient } from '@/lib/convex/client';
import type {
  CreatePrescriptionRequest,
  DeletePrescriptionResponse,
  PrescriptionListResponse,
  PrescriptionResponse,
  UpdatePrescriptionRequest
} from './types';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

function nullToUndef(
  s: string | null | undefined
): string | undefined {
  if (s === null || s === undefined) {
    return undefined;
  }
  return s;
}

function mapMedicationForCreate(
  m: CreatePrescriptionRequest['medications'][number]
) {
  return {
    drugName: m.drugName,
    dosage: nullToUndef(m.dosage),
    route: nullToUndef(m.route),
    frequency: nullToUndef(m.frequency),
    duration: nullToUndef(m.duration),
    specialInstructions: nullToUndef(m.specialInstructions),
    sortOrder: m.sortOrder
  };
}

function mapMedicationForUpdate(
  m: CreatePrescriptionRequest['medications'][number]
) {
  return {
    drugName: m.drugName,
    dosage: m.dosage === undefined ? undefined : m.dosage,
    route: m.route === undefined ? undefined : m.route,
    frequency: m.frequency === undefined ? undefined : m.frequency,
    duration: m.duration === undefined ? undefined : m.duration,
    specialInstructions:
      m.specialInstructions === undefined ? undefined : m.specialInstructions,
    sortOrder: m.sortOrder
  };
}

async function getPrescriptionsForPatient(
  patientId: string
): Promise<PrescriptionListResponse> {
  const list = (await requireConvexClient().query(
    convexApi.prescriptions.listDetailedForPatient,
    { patientId: patientId as never }
  )) as PrescriptionResponse[];

  return { data: list };
}

async function getPrescriptionFn(
  prescriptionId: string
): Promise<PrescriptionResponse> {
  return (await requireConvexClient().query(convexApi.prescriptions.get, {
    prescriptionId: prescriptionId as never
  })) as PrescriptionResponse;
}

async function createPrescriptionFn(
  body: CreatePrescriptionRequest
): Promise<PrescriptionResponse> {
  const { prescriptionId } = (await requireConvexClient().mutation(
    convexApi.prescriptions.create,
    {
      patientId: body.patientId as never,
      clinicalDiagnosis: nullToUndef(body.clinicalDiagnosis) ?? undefined,
      notes: nullToUndef(body.notes) ?? undefined,
      medications: body.medications.map(mapMedicationForCreate)
    }
  )) as { prescriptionId: string };

  return getPrescriptionFn(prescriptionId);
}

async function updatePrescriptionFn(
  prescriptionId: string,
  body: UpdatePrescriptionRequest
): Promise<PrescriptionResponse> {
  await requireConvexClient().mutation(convexApi.prescriptions.update, {
    prescriptionId: prescriptionId as never,
    clinicalDiagnosis:
      body.clinicalDiagnosis === undefined
        ? undefined
        : body.clinicalDiagnosis,
    notes: body.notes === undefined ? undefined : body.notes,
    medications:
      body.medications === undefined
        ? undefined
        : body.medications.map(mapMedicationForUpdate)
  });

  return getPrescriptionFn(prescriptionId);
}

async function deletePrescriptionFn(
  prescriptionId: string
): Promise<DeletePrescriptionResponse> {
  await requireConvexClient().mutation(convexApi.prescriptions.remove, {
    prescriptionId: prescriptionId as never
  });

  return { success: true };
}

export {
  getPrescriptionFn,
  getPrescriptionsForPatient,
  createPrescriptionFn,
  updatePrescriptionFn,
  deletePrescriptionFn
};

export const functions = {
  getPrescriptions: getPrescriptionsForPatient,
  getPrescription: getPrescriptionFn,
  createPrescription: createPrescriptionFn,
  updatePrescription: updatePrescriptionFn,
  deletePrescription: deletePrescriptionFn
};
