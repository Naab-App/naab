import {
  PATIENT_TREATMENT_PLAN_HIGHLIGHT_STORAGE_KEY,
  PATIENT_VISIT_HIGHLIGHT_STORAGE_KEY
} from '@/constants/core/notifications-popover';

const PATIENT_VISIT_HIGHLIGHT_EVENT = 'naab:patient-detail:visit-highlight';
const PATIENT_TREATMENT_PLAN_HIGHLIGHT_EVENT =
  'naab:patient-detail:treatment-plan-highlight';

type PatientVisitHighlightHandler = (visitId: string) => void;
type PatientTreatmentPlanHighlightHandler = (treatmentPlanId: string) => void;

function normalizeVisitHighlightId(visitId: string | null | undefined) {
  const normalized = visitId?.trim();

  return normalized && normalized.length > 0 ? normalized : null;
}

function normalizeTreatmentPlanHighlightId(
  treatmentPlanId: string | null | undefined
) {
  const normalized = treatmentPlanId?.trim();

  return normalized && normalized.length > 0 ? normalized : null;
}

export function readPatientVisitHighlightId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return normalizeVisitHighlightId(
    window.sessionStorage.getItem(PATIENT_VISIT_HIGHLIGHT_STORAGE_KEY)
  );
}

export function readPatientTreatmentPlanHighlightId(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }

  return normalizeTreatmentPlanHighlightId(
    window.sessionStorage.getItem(PATIENT_TREATMENT_PLAN_HIGHLIGHT_STORAGE_KEY)
  );
}

export function clearPatientVisitHighlightId() {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(PATIENT_VISIT_HIGHLIGHT_STORAGE_KEY);
}

export function clearPatientTreatmentPlanHighlightId() {
  if (typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.removeItem(
    PATIENT_TREATMENT_PLAN_HIGHLIGHT_STORAGE_KEY
  );
}

export function preparePatientVisitHighlight(
  visitId: string | null | undefined
) {
  const normalizedVisitId = normalizeVisitHighlightId(visitId);
  if (!normalizedVisitId || typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.setItem(
    PATIENT_VISIT_HIGHLIGHT_STORAGE_KEY,
    normalizedVisitId
  );
  window.dispatchEvent(
    new CustomEvent(PATIENT_VISIT_HIGHLIGHT_EVENT, {
      detail: { visitId: normalizedVisitId }
    })
  );
}

export function preparePatientTreatmentPlanHighlight(
  treatmentPlanId: string | null | undefined
) {
  const normalizedTreatmentPlanId =
    normalizeTreatmentPlanHighlightId(treatmentPlanId);
  if (!normalizedTreatmentPlanId || typeof window === 'undefined') {
    return;
  }

  window.sessionStorage.setItem(
    PATIENT_TREATMENT_PLAN_HIGHLIGHT_STORAGE_KEY,
    normalizedTreatmentPlanId
  );
  window.dispatchEvent(
    new CustomEvent(PATIENT_TREATMENT_PLAN_HIGHLIGHT_EVENT, {
      detail: { treatmentPlanId: normalizedTreatmentPlanId }
    })
  );
}

export function subscribeToPatientVisitHighlight(
  handler: PatientVisitHighlightHandler
) {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handleHighlightEvent = (event: Event) => {
    if (!(event instanceof CustomEvent)) {
      return;
    }

    const visitId =
      typeof event.detail?.visitId === 'string'
        ? normalizeVisitHighlightId(event.detail.visitId)
        : null;

    if (visitId) {
      handler(visitId);
    }
  };

  window.addEventListener(PATIENT_VISIT_HIGHLIGHT_EVENT, handleHighlightEvent);

  return () => {
    window.removeEventListener(
      PATIENT_VISIT_HIGHLIGHT_EVENT,
      handleHighlightEvent
    );
  };
}

export function subscribeToPatientTreatmentPlanHighlight(
  handler: PatientTreatmentPlanHighlightHandler
) {
  if (typeof window === 'undefined') {
    return () => undefined;
  }

  const handleHighlightEvent = (event: Event) => {
    if (!(event instanceof CustomEvent)) {
      return;
    }

    const treatmentPlanId =
      typeof event.detail?.treatmentPlanId === 'string'
        ? normalizeTreatmentPlanHighlightId(event.detail.treatmentPlanId)
        : null;

    if (treatmentPlanId) {
      handler(treatmentPlanId);
    }
  };

  window.addEventListener(
    PATIENT_TREATMENT_PLAN_HIGHLIGHT_EVENT,
    handleHighlightEvent
  );

  return () => {
    window.removeEventListener(
      PATIENT_TREATMENT_PLAN_HIGHLIGHT_EVENT,
      handleHighlightEvent
    );
  };
}
