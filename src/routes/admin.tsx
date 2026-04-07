import { adminSearchSchema } from '@/schemas/routes/admin';
import { createFileRoute, lazyRouteComponent } from '@tanstack/react-router';

export const Route = createFileRoute('/admin')({
  validateSearch: adminSearchSchema,
  component: lazyRouteComponent(
    () => import('@/pages/admin/session-replays-page'),
    'SessionReplaysPage'
  )
});
