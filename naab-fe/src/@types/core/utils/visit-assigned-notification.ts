export interface VisitAssignedNotificationMetadata {
  visitId: string | null;
  patientId: string | null;
}

export interface AssignedVisitTarget {
  patientId: string;
  visitId: string;
}
