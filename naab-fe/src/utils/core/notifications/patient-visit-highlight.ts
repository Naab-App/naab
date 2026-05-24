import {
  PATIENT_TREATMENT_PLAN_HIGHLIGHT_STORAGE_KEY,
  PATIENT_VISIT_HIGHLIGHT_STORAGE_KEY
} from '@/constants/core/notifications-popover';
import { getTrimmedName } from '@/utils/common/trimmed-string';

interface HighlightChannelOptions {
  storageKey: string;
  eventName: string;
  detailKey: string;
}

function createHighlightChannel(options: HighlightChannelOptions) {
  const { storageKey, eventName, detailKey } = options;

  function read(): string | null {
    if (typeof window === 'undefined') {
      return null;
    }

    return getTrimmedName(window.sessionStorage.getItem(storageKey));
  }

  function clear() {
    if (typeof window === 'undefined') {
      return;
    }

    window.sessionStorage.removeItem(storageKey);
  }

  function prepare(id: string | null | undefined) {
    const normalizedId = getTrimmedName(id);
    if (!normalizedId || typeof window === 'undefined') {
      return;
    }

    window.sessionStorage.setItem(storageKey, normalizedId);
    window.dispatchEvent(
      new CustomEvent(eventName, {
        detail: { [detailKey]: normalizedId }
      })
    );
  }

  function subscribe(handler: (id: string) => void) {
    if (typeof window === 'undefined') {
      return () => {};
    }

    const handleHighlightEvent = (event: Event) => {
      if (!(event instanceof CustomEvent)) {
        return;
      }

      const id = getTrimmedName(event.detail?.[detailKey]);
      if (id) {
        handler(id);
      }
    };

    window.addEventListener(eventName, handleHighlightEvent);

    return () => {
      window.removeEventListener(eventName, handleHighlightEvent);
    };
  }

  return { read, clear, prepare, subscribe };
}

const visitHighlight = createHighlightChannel({
  storageKey: PATIENT_VISIT_HIGHLIGHT_STORAGE_KEY,
  eventName: 'naab:patient-detail:visit-highlight',
  detailKey: 'visitId'
});

const treatmentPlanHighlight = createHighlightChannel({
  storageKey: PATIENT_TREATMENT_PLAN_HIGHLIGHT_STORAGE_KEY,
  eventName: 'naab:patient-detail:treatment-plan-highlight',
  detailKey: 'treatmentPlanId'
});

export const readPatientVisitHighlightId = visitHighlight.read;
export const clearPatientVisitHighlightId = visitHighlight.clear;
export const preparePatientVisitHighlight = visitHighlight.prepare;
export const subscribeToPatientVisitHighlight = visitHighlight.subscribe;

export const readPatientTreatmentPlanHighlightId = treatmentPlanHighlight.read;
export const clearPatientTreatmentPlanHighlightId = treatmentPlanHighlight.clear;
export const subscribeToPatientTreatmentPlanHighlight =
  treatmentPlanHighlight.subscribe;
