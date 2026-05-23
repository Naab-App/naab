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
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { prefetchQuery } from '@/utils/common/prefetch-query';

const PATIENT_DETAIL_PREFETCH_SPECS = [
  (patientId: string) => patientQueries.detail(patientId),
  (patientId: string) => allergyQueries.patient({ patientId }),
  (patientId: string) => patientQueries.dentists(patientId),
  (patientId: string) => visitQueries.punctuality(patientId),
  (patientId: string) => visitQueries.toothHistory(patientId),
  (patientId: string) => visitQueries.list({ patientId }),
  (patientId: string) => visitQueries.list({ patientId, limit: 500 }),
  (patientId: string) => invoiceQueries.list({ patientId }),
  (patientId: string) => invoiceQueries.list({ patientId, limit: 1 }),
  (patientId: string) => prescriptionQueries.list({ patientId }),
  (patientId: string) => patientAttachmentQueries.list({ patientId }),
  () => dentistQueries.summary({ page: 1, limit: 100 }),
  () => branchQueries.list({ limit: 100, isActive: true }),
  () => treatmentQueries.summary(),
  () => treatmentQueries.summary({ isActive: true })
] as const;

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

      for (const buildQuery of PATIENT_DETAIL_PREFETCH_SPECS) {
        prefetchQuery(queryClient, buildQuery(patientId));
      }
    },
    [queryClient, router]
  );
}
