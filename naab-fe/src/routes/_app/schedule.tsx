import { createFileRoute } from '@tanstack/react-router';
import { SchedulePage } from '@/pages/_app/schedule';

// import { createAppTableRouteLoader } from '@/utils/core/loaders/create-app-table-route-loader';

export const Route = createFileRoute('/_app/schedule')({
  // loader: createAppTableRouteLoader('/schedule'),
  component: SchedulePage
});
