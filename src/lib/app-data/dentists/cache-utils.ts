import type { QueryClient } from '@/lib/react-query-compat';
import type { OptimisticContext } from '../common/cache-utils-factory';
import { createCacheUtils } from '../common/cache-utils-factory';
import { treasuryKeys } from '../treasury/keys';
import { visitsKeys } from '../visits/keys';
import { dentistsKeys } from './keys';
import type {
  CreateDentistRequest,
  DentistListResponse,
  DentistResponse,
  DentistSummaryListResponse,
  EligibleMembersResponse,
  UpdateDentistRequest
} from './types';

type DentistListItem = DentistListResponse['data'][number];
type DentistSummaryItem = DentistSummaryListResponse['data'][number];

export type DentistOptimisticContext = OptimisticContext<
  DentistResponse,
  DentistListResponse,
  DentistSummaryListResponse
>;

const cacheUtils = createCacheUtils<
  DentistResponse,
  DentistListResponse,
  CreateDentistRequest,
  UpdateDentistRequest,
  DentistListItem,
  DentistSummaryItem,
  DentistSummaryListResponse
>({
  keys: {
    all: dentistsKeys.all,
    lists: dentistsKeys.lists,
    detail: dentistsKeys.detail
  },
  createOptimisticItem: (newDentist) => ({
    id: crypto.randomUUID(),
    memberId: newDentist.memberId,
    userId: newDentist.memberId,
    organizationId: '',
    licenseNumber: newDentist.licenseNumber ?? null,
    specialization: newDentist.specialization ?? null,
    phone: newDentist.phone ?? null,
    bio: newDentist.bio ?? null,
    color: '#4F46E5',
    commissionRate: 0,
    user: {
      id: newDentist.memberId,
      name: '',
      email: '',
      image: null
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }),
  summary: {
    keys: {
      summaries: dentistsKeys.summaries,
      infiniteSummaries: dentistsKeys.infiniteSummaries
    },
    createOptimisticSummary: (newDentist, tempId) => ({
      id: tempId ?? crypto.randomUUID(),
      memberId: newDentist.memberId,
      userId: newDentist.memberId,
      specialization: newDentist.specialization ?? null,
      color: '#4F46E5',
      user: {
        id: newDentist.memberId,
        name: '',
        image: null
      }
    }),
    createSummaryFromResponse: (data) => ({
      id: data.id,
      memberId: data.memberId,
      userId: data.userId,
      specialization: data.specialization ?? null,
      color: data.color,
      user: {
        id: data.user.id,
        name: data.user.name,
        image: data.user.image ?? null
      }
    }),
    shouldUpdateSummary: (updates) => updates.specialization !== undefined,
    updateSummaryItem: (item, updates) => ({
      ...item,
      ...(updates.specialization !== undefined
        ? { specialization: updates.specialization }
        : {})
    })
  },
  additionalInvalidations: (queryClient) => {
    queryClient.invalidateQueries({ queryKey: visitsKeys.lists() });
  }
});

export const onMutateCreateDentist = cacheUtils.onMutateCreate;
export const onMutateUpdateDentist = cacheUtils.onMutateUpdate;
export const onMutateDeleteDentist = cacheUtils.onMutateDelete;
export const onErrorDentist = cacheUtils.onError;
export const onSettledDentist = cacheUtils.onSettled;
export const setDentistCreatedFromResponse = cacheUtils.setCreatedFromResponse;
export const setDentistFromResponse = cacheUtils.setUpdatedFromResponse;

export interface PromoteMemberOptimisticContext {
  previousEligibleMembers: EligibleMembersResponse | undefined;
}

export async function onMutatePromoteMember(
  queryClient: QueryClient,
  memberId: string
): Promise<PromoteMemberOptimisticContext> {
  await queryClient.cancelQueries({ queryKey: dentistsKeys.eligibleMembers() });

  const previousEligibleMembers =
    queryClient.getQueryData<EligibleMembersResponse>(
      dentistsKeys.eligibleMembers()
    );

  queryClient.setQueryData<EligibleMembersResponse>(
    dentistsKeys.eligibleMembers(),
    (old) => {
      if (!old) return old;

      return old.filter((member) => member.memberId !== memberId);
    }
  );

  return { previousEligibleMembers };
}

export function onErrorPromoteMember(
  queryClient: QueryClient,
  context: PromoteMemberOptimisticContext | undefined
): void {
  if (!context?.previousEligibleMembers) return;

  queryClient.setQueryData(
    dentistsKeys.eligibleMembers(),
    context.previousEligibleMembers
  );
}

export function invalidateDentistTreasurySummary(
  queryClient: QueryClient
): void {
  queryClient.invalidateQueries({ queryKey: [...treasuryKeys.all, 'summary'] });
}
