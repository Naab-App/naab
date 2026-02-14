import { api } from '@/api';
import { createFileRoute } from '@tanstack/react-router';
import { CreateClinicPage } from '@/pages/_auth/create-clinic';
import { prefetchQueries } from '@/utils/core/route-guards';

export const Route = createFileRoute('/_auth/create-clinic')({
  beforeLoad: async () => {
    await prefetchQueries(null, [
      [null, api.clinics.queryOptions.list()],
      [null, api.clinics.queryOptions.userInvitations()]
    ]);
  },
  component: CreateClinicPage
});
