import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import { useRouterState } from '@tanstack/react-router';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { CreateVisitDialog } from '@/components/dialogts/pages/_app/patient-detail/create-visit-dialog';
import { useCreateVisitDialog } from '@/hooks/pages/_app/patient-detail/create-visit-dialog';
import type { CreateVisitDialogPatient } from '@/stores/dialogs/store';

export function CreateVisitDialogManager() {
  const pathname = useRouterState({
    select: (state) => state.location.pathname
  });

  const routePatientId = useMemo(() => {
    const match = pathname.match(/^\/patients\/([^/]+)\/?$/);

    return match?.[1];
  }, [pathname]);

  const authedQuerySkip = useConvexAuthedQuerySkip();
  const patientDataRaw = useQuery(
    convexApi.patients.get,
    routePatientId && !authedQuerySkip
      ? { patientId: routePatientId }
      : 'skip'
  );
  const patientData = patientDataRaw ?? null;

  const defaultPatient = useMemo<CreateVisitDialogPatient | null>(() => {
    if (!patientData) {
      return null;
    }

    return {
      id: patientData.id,
      fullName: patientData.fullName,
      customId: patientData.customId ?? null,
      photoUrl: patientData.photoUrl ?? null,
      primaryDentistId: patientData.primaryDentistId ?? null,
      organizationId: patientData.organizationId
    };
  }, [patientData]);

  const createVisitDialog = useCreateVisitDialog({
    defaultPatientId: routePatientId,
    defaultPatient,
    isPatientContext: !!routePatientId
  });

  return <CreateVisitDialog createVisitDialog={createVisitDialog} />;
}
