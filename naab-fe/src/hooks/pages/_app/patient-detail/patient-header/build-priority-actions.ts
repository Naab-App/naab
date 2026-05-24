import type {
  PatientHeaderPriorityActions,
  PriorityActionKey
} from '@/@types/pages/_app/patient-detail/patient-header/patient-header-actions';
import { MAX_VISIBLE_PATIENT_HEADER_PRIORITY_ACTIONS } from '@/constants/pages/_app/patient-detail';

interface BuildPatientHeaderPriorityActionsOptions {
  canCreateVisit: boolean;
  contactAction: 'call' | 'email' | null;
  canUploadAttachments: boolean;
}

export function buildPatientHeaderPriorityActions(
  options: BuildPatientHeaderPriorityActionsOptions
): PatientHeaderPriorityActions {
  const keys: PriorityActionKey[] = [];

  if (options.canCreateVisit) {
    keys.push('addVisit');
  }
  if (options.contactAction === 'call') {
    keys.push('call');
  }
  if (options.canUploadAttachments) {
    keys.push('uploadFiles');
  }

  return {
    toolbar: keys.slice(0, MAX_VISIBLE_PATIENT_HEADER_PRIORITY_ACTIONS),
    overflow: keys.slice(MAX_VISIBLE_PATIENT_HEADER_PRIORITY_ACTIONS)
  };
}
