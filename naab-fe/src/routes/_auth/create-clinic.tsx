import { createFileRoute } from '@tanstack/react-router';
import { CreateClinicPage } from '@/pages/_auth/create-clinic';

export const Route = createFileRoute('/_auth/create-clinic')({
  component: CreateClinicPage
});
