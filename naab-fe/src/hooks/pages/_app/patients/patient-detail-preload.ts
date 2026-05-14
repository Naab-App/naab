import { useCallback, useRef } from 'react';
import { queries as allergyQueries } from '@/lib/convex/data/allergies/queries';
import { queries as branchQueries } from '@/lib/convex/data/branches/queries';
import { queries as dentistQueries } from '@/lib/convex/data/dentists/queries';
import { queries as invoiceQueries } from '@/lib/convex/data/invoices/queries';
import { queries as patientAttachmentQueries } from '@/lib/convex/data/patient-attachments/queries';
import { queries as patientQueries } from '@/lib/convex/data/patients/queries';
import { queries as prescriptionQueries } from '@/lib/convex/data/prescriptions/queries';
import { queries as treatmentQueries } from '@/lib/convex/data/treatments/queries';
import { queries as visitQueries } from '@/lib/convex/data/visits/queries';
import { type QueryClient, useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';

type PrefetchQueryArg = Parameters<QueryClient['prefetchQuery']>[0];

/** Convex suspense query descriptors are not assignable to prefetchQuery generics; narrow at runtime. */
function prefetchQuery(queryClient: QueryClient, options: unknown) {
  void queryClient
    .prefetchQuery(options as PrefetchQueryArg)
    .catch(() => undefined);
}

export function usePatientDetailPreload() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const warmedPatientIdsRef = useRef<Set<string>>(new Set());

  return useCallback(
    (patientId: string) => {
      if (!patientId || warmedPatientIdsRef.current.has(patientId)) {
        return;
      }

      warmedPatientIdsRef.current.add(patientId);

      void router
        .preloadRoute({
          to: '/patients/$patientId',
          params: { patientId }
        })
        .catch(() => {
          warmedPatientIdsRef.current.delete(patientId);
        });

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
    },
    [queryClient, router]
  );
}
