import { api } from '@/api';
import { queryClient } from '@/integrations/tanstack-query/root-provider';
import { createFileRoute } from '@tanstack/react-router';

import { CreateClinicPage } from '@/pages/_auth';

export const Route = createFileRoute('/_auth/create-clinic')({
  beforeLoad: async () => {
    await Promise.all([
      queryClient.ensureQueryData(api.clinics.queryOptions.list()),
      queryClient.ensureQueryData(api.clinics.queryOptions.userInvitations())
    ]);
  },
  component: CreateClinicPage
});
