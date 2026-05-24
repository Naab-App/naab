import { useCallback, useRef } from 'react';
import {
  prefetchPatientDetailClinicContextQueries,
  prefetchPatientDetailQueries
} from '@/hooks/pages/_app/patients/patient-detail-preload-queries';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';

export function usePatientDetailPreload() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const warmedPatientIdsRef = useRef<Set<string>>(new Set());

  return useCallback(
    (patientId: string) => {
      if (!patientId.length || warmedPatientIdsRef.current.has(patientId)) {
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

      prefetchPatientDetailQueries(queryClient, patientId);

      if (!warmedClinicContextRef.current) {
        warmedClinicContextRef.current = true;
        prefetchPatientDetailClinicContextQueries(queryClient);
      }
    },
    [queryClient, router]
  );
}
