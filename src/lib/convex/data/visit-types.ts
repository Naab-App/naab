import type { UpdateVisitRequest } from '@/lib/convex/api';

export interface UpdateVisitMutationVariables {
  visitId: string;
  body: UpdateVisitRequest;
  patientId: string;
}

export interface BatchSyncDentistContext {
  myDentistId: string | null;
  visitDentistId: string;
  commissionRate: number;
}
