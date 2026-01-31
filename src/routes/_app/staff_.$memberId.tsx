import { createFileRoute } from '@tanstack/react-router';

import { StaffDetailPage } from '@/pages/_app/staff-detail';

export const Route = createFileRoute('/_app/staff_/$memberId')({
  component: StaffDetailPage
});
