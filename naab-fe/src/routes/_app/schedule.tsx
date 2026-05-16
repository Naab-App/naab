import { createFileRoute } from '@tanstack/react-router';
import { SchedulePage } from '@/pages/_app/schedule';
import { createStaticRouteDataLoader } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/schedule')({
  component: SchedulePage,
  loader: createStaticRouteDataLoader('/schedule')
});
