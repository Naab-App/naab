export type PriorityActionKey = 'addVisit' | 'call' | 'uploadFiles';

export interface PatientHeaderPriorityActions {
  toolbar: PriorityActionKey[];
  overflow: PriorityActionKey[];
}
