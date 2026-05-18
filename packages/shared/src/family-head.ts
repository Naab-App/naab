export interface FamilyHeadCandidate {
  id: string;
  fullName?: string | null;
}

function normalizeFamilyHeadCandidateName(value: string | null | undefined) {
  return value?.trim().toLowerCase() ?? '';
}

export function compareFamilyHeadCandidates(
  left: FamilyHeadCandidate,
  right: FamilyHeadCandidate
): number {
  const leftName = normalizeFamilyHeadCandidateName(left.fullName);
  const rightName = normalizeFamilyHeadCandidateName(right.fullName);
  const leftHasName = leftName.length > 0;
  const rightHasName = rightName.length > 0;

  if (leftHasName !== rightHasName) {
    return leftHasName ? -1 : 1;
  }

  if (leftName !== rightName) {
    return leftName < rightName ? -1 : 1;
  }

  const leftId = String(left.id);
  const rightId = String(right.id);

  if (leftId === rightId) {
    return 0;
  }

  return leftId < rightId ? -1 : 1;
}

export function selectNextFamilyHeadPatientId(
  candidates: readonly FamilyHeadCandidate[]
): string | null {
  let selected: FamilyHeadCandidate | null = null;

  for (const candidate of candidates) {
    if (
      selected === null ||
      compareFamilyHeadCandidates(candidate, selected) < 0
    ) {
      selected = candidate;
    }
  }

  return selected ? String(selected.id) : null;
}
