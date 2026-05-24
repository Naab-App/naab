const collapsedTreatmentPlanIdsByPatientId = new Map<string, Set<string>>();

export function readCollapsedTreatmentPlanIds(
  patientId: string | null | undefined
) {
  if (!patientId) {
    return new Set<string>();
  }

  return new Set(collapsedTreatmentPlanIdsByPatientId.get(patientId) ?? []);
}

export function hasCollapsedTreatmentPlanIdsCache(
  patientId: string | null | undefined
) {
  return !!patientId && collapsedTreatmentPlanIdsByPatientId.has(patientId);
}

export function writeCollapsedTreatmentPlanIds(
  patientId: string | null | undefined,
  ids: Set<string>
) {
  if (!patientId) {
    return;
  }

  if (ids.size === 0) {
    collapsedTreatmentPlanIdsByPatientId.delete(patientId);

    return;
  }

  collapsedTreatmentPlanIdsByPatientId.set(patientId, new Set(ids));
}
