import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { isOptimisticPatientId } from '@/lib/convex/data/patients/optimistics';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { queries as patientAttachmentQueries } from '@/lib/convex/data/patient-attachments/queries';
import { queries as prescriptionQueries } from '@/lib/convex/data/prescriptions/queries';
import { queries as treatmentQueries } from '@/lib/convex/data/treatments/queries';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import { type QueryClient } from '@tanstack/react-query';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

function prefetchQuery(
  queryClient: QueryClient,
  options: PrefetchQueryArg
): void {
  void queryClient.prefetchQuery(options).catch(() => undefined);
}

export function prefetchPatientDetailClinicContextQueries(
  queryClient: QueryClient
): void {
  prefetchQuery(
    queryClient,
    dentistQueries.summary({ page: 1, limit: 100 })
  );
  prefetchQuery(
    queryClient,
    branchQueries.list({ limit: 100, isActive: true })
  );
  prefetchQuery(queryClient, treatmentQueries.summary());
  prefetchQuery(queryClient, treatmentQueries.summary({ isActive: true }));
}

function prefetchPatientScopedQueries(
  queryClient: QueryClient,
  patientId: string
): void {
  prefetchQuery(queryClient, patientQueries.detail(patientId));
  prefetchQuery(queryClient, allergyQueries.patient({ patientId }));
  prefetchQuery(queryClient, patientQueries.dentists(patientId));
  prefetchQuery(queryClient, visitQueries.punctuality(patientId));
  prefetchQuery(queryClient, visitQueries.toothHistory(patientId));
  prefetchQuery(queryClient, visitQueries.list({ patientId }));
  prefetchQuery(queryClient, visitQueries.list({ patientId, limit: 500 }));
  prefetchQuery(queryClient, invoiceQueries.list({ patientId }));
  prefetchQuery(queryClient, invoiceQueries.list({ patientId, limit: 1 }));
  prefetchQuery(queryClient, prescriptionQueries.list({ patientId }));
  prefetchQuery(queryClient, patientAttachmentQueries.list({ patientId }));
}

export function prefetchPatientDetailQueries(
  queryClient: QueryClient,
  patientId: string
): void {
  if (!patientId.length || isOptimisticPatientId(patientId)) {
    return;
  }

  prefetchPatientScopedQueries(queryClient, patientId);
}
