import { GC_TIME, STALE_TIME } from '@/lib/convex/live-data/common/constants';
import type { UseQueryOptions } from '@/lib/convex/live-state';
import { useMutation, useQuery, useQueryClient } from '@/lib/convex/live-state';
import { keys } from './keys';
import { functions } from './requests';
import type {
  ActiveClinicSetupItem,
  ClinicSetupSelectionItem
} from '../common/api-types';

export const hooks = {
  useGetClinics: (
    options?: Omit<
      UseQueryOptions<ClinicSetupSelectionItem[], Error>,
      'queryKey' | 'queryFn'
    >
  ) =>
    useQuery({
      queryKey: keys.list(),
      queryFn: functions.getClinics,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      ...options
    }),
  useGetActiveClinic: (
    options?: Omit<
      UseQueryOptions<ActiveClinicSetupItem | null, Error>,
      'queryKey' | 'queryFn'
    >
  ) =>
    useQuery({
      queryKey: keys.active(),
      queryFn: functions.getActiveClinic,
      staleTime: STALE_TIME.LONG,
      gcTime: GC_TIME.LONG,
      ...options
    }),
  useCreateClinic: () => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.create(),
      mutationFn: functions.createClinic,
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: keys.list() }),
          queryClient.invalidateQueries({ queryKey: keys.active() })
        ]);
      }
    });
  },
  useSetActiveClinic: () => {
    const queryClient = useQueryClient();

    return useMutation({
      mutationKey: keys.setActive(),
      mutationFn: functions.setActiveClinic,
      onSuccess: async () => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: keys.list() }),
          queryClient.invalidateQueries({ queryKey: keys.active() })
        ]);
      }
    });
  }
};
