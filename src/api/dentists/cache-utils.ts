import { createCacheUtils, type OptimisticContext } from '../common';
import { dentistsKeys } from './keys';
import type {
  CreateDentistRequest,
  DentistListResponse,
  DentistResponse,
  DentistSummaryListResponse,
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
    userId: newDentist.userId,
    organizationId: '',
    licenseNumber: newDentist.licenseNumber ?? null,
    specialization: newDentist.specialization ?? null,
    phone: newDentist.phone ?? null,
    bio: newDentist.bio ?? null,
    user: {
      id: newDentist.userId,
      name: '',
      email: '',
      image: null
    },
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }),
  summary: {
    keys: { summaries: dentistsKeys.summaries },
    createOptimisticSummary: (newDentist) => ({
      id: crypto.randomUUID(),
      userId: newDentist.userId,
      specialization: newDentist.specialization ?? null,
      user: {
        id: newDentist.userId,
        name: '',
        image: null
      }
    }),
    shouldUpdateSummary: (updates) => updates.specialization !== undefined,
    updateSummaryItem: (item, updates) => ({
      ...item,
      ...(updates.specialization !== undefined && { specialization: updates.specialization })
    })
  }
});

export const onMutateCreateDentist = cacheUtils.onMutateCreate;
export const onMutateUpdateDentist = cacheUtils.onMutateUpdate;
export const onMutateDeleteDentist = cacheUtils.onMutateDelete;
export const onErrorDentist = cacheUtils.onError;
export const onSettledDentist = cacheUtils.onSettled;

// Convenience aliases for consistency with other cache-utils
export const optimisticUpdateDentist = cacheUtils.onMutateUpdate;
export const rollbackDentist = cacheUtils.onError;
