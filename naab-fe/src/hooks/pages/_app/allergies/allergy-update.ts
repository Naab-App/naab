import type {
  AllergyListItem,
  DangerLevel,
  UpdateAllergyRequest
} from '@/lib/convex/data/allergies/types';

export interface AllergyFormPayload {
  name: string;
  dangerLevel: DangerLevel;
  description: string | null;
}

export function getAllergyFormChanges(
  selected: AllergyListItem,
  payload: AllergyFormPayload
) {
  const nameChanged = payload.name !== selected.name.trim();
  const nonNameChanged =
    payload.dangerLevel !== selected.dangerLevel ||
    payload.description !== (selected.description ?? null);

  return {
    nameChanged,
    hasChanges: nameChanged || nonNameChanged
  };
}

export function buildAllergyUpdateBody(
  payload: AllergyFormPayload,
  nameChanged: boolean
): UpdateAllergyRequest {
  return {
    ...(nameChanged ? { name: payload.name } : {}),
    dangerLevel: payload.dangerLevel,
    description: payload.description
  };
}
