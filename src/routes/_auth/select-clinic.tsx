import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import {
  createFileRoute,
  lazyRouteComponent,
  redirect
} from '@tanstack/react-router';
import { prefetchQueries } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_auth/select-clinic')({
  beforeLoad: async () => {
    const [clinicsWithOwner] = await Promise.all([
      queryClient.fetchQuery({
        ...api.clinics.queryOptions.withOwner(),
        queryFn: api.clinics.functions.getClinicsWithOwner,
        staleTime: 0
      }),
      prefetchQueries(null, [
        [null, api.clinics.queryOptions.userInvitations()]
      ])
    ]);

    if (clinicsWithOwner.length === 0) {
      throw redirect({ to: '/create-clinic', replace: true });
    }
  },
  component: lazyRouteComponent(
    () => import('@/pages/_auth/select-clinic'),
    'SelectClinicPage'
  )
});
