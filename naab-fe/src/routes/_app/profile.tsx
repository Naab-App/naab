import { createFileRoute } from '@tanstack/react-router';
import { ProfilePage } from '@/pages/_app/profile';
import { createStaticRouteDataLoader } from '@/utils/core/route-data-warmup';

export const Route = createFileRoute('/_app/profile')({
  component: ProfilePage,
  loader: createStaticRouteDataLoader('/profile')
});
