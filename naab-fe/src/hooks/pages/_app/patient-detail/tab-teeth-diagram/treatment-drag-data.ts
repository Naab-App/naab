import type { DraggableTreatment } from '@/@types/pages/_app/patient-detail/tab-teeth-diagram/draggable-treatment-card';

const TREATMENT_DRAG_DATA_TYPE = 'treatment';

interface TreatmentDragData {
  type: typeof TREATMENT_DRAG_DATA_TYPE;
  treatmentId: string;
  treatment: DraggableTreatment;
}

interface ToothDropData {
  toothNumber: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function readTreatmentDragData(
  data: unknown
): TreatmentDragData | null {
  if (!isRecord(data)) {
    return null;
  }

  if (data.type !== TREATMENT_DRAG_DATA_TYPE) {
    return null;
  }

  if (typeof data.treatmentId !== 'string') {
    return null;
  }

  if (!isRecord(data.treatment) || typeof data.treatment.id !== 'string') {
    return null;
  }

  return {
    type: TREATMENT_DRAG_DATA_TYPE,
    treatmentId: data.treatmentId,
    treatment: data.treatment as DraggableTreatment
  };
}

export function readToothDropData(data: unknown): ToothDropData | null {
  if (!isRecord(data)) {
    return null;
  }

  if (typeof data.toothNumber !== 'number') {
    return null;
  }

  return { toothNumber: data.toothNumber };
}
