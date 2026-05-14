import { createFileRoute } from '@tanstack/react-router';
import { SelectClinicPage } from '@/pages/_auth/select-clinic';

export const Route = createFileRoute('/_auth/select-clinic')({
  component: SelectClinicPage
});
