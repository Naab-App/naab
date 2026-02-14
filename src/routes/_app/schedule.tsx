import { createFileRoute } from '@tanstack/react-router';
import { SchedulePage } from '@/pages/_app/schedule';
import { loader } from '@/utils/pages/_app/schedule';

export const Route = createFileRoute('/_app/schedule')({
  loader,
  component: SchedulePage
});
