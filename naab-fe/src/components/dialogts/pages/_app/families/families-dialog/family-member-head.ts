export function resolveRetainedFamilyHeadPatientId(
  memberPatientIds: string[],
  headPatientId: string | null
): string | null {
  if (headPatientId === null) {
    return null;
  }

  return memberPatientIds.includes(headPatientId) ? headPatientId : null;
}
