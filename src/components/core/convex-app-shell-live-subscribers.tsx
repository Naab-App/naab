import { api as convexApi } from '@/lib/convex/api';
import { useConvexAppLivePatientsListStore } from '@/stores/convex-app-live-patients-list';
import { useQuery } from 'convex/react';

export function ConvexAppShellLiveSubscribers() {
  const listParams = useConvexAppLivePatientsListStore((s) => s.listParams);

  useQuery(
    convexApi.patients.list,
    listParams === null ? 'skip' : listParams
  );

  return null;
}
