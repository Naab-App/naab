import { createFileRoute } from '@tanstack/react-router';
import { DashboardPage } from '@/pages/_app/dashboard';
import { loader } from '@/utils/pages/_app/dashboard';

export const Route = createFileRoute('/_app/dashboard')({
  loader,
  component: DashboardPage
});
