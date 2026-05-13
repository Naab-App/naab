import { warmSelectClinicRouteData } from '@/lib/routing/app-shell-data-warmers';
import { createFileRoute } from '@tanstack/react-router';
import { SelectClinicPage } from '@/pages/_auth/select-clinic';

export const Route = createFileRoute('/_auth/select-clinic')({
  loader: ({ context }) => warmSelectClinicRouteData(context.queryClient),
  component: SelectClinicPage
});
