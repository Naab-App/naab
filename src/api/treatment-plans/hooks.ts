import { dashboardKeys } from '@/api/dashboard/keys';
import { invoicesKeys } from '@/api/invoices/keys';
import type { InvoiceListResponse } from '@/api/invoices/types';
import {
  type UseMutationOptions,
  useMutation,
  useQuery,
  useQueryClient
} from '@tanstack/react-query';

import {
  type TreatmentPlanOptimisticContext,
  onErrorTreatmentPlan,
  onSettledTreatmentPlan
} from './cache-utils';
import { treatmentPlansKeys } from './keys';
import {
  addProcedureFn,
  createTreatmentPlanFn,
  deleteProcedureFn,
  deleteTreatmentPlanFn,
  getTreatmentPlanFn,
  getTreatmentPlansFn,
  updateProcedureFn,
  updateTreatmentPlanFn
} from './requests';
import type {
  AddProcedureRequest,
  AddProcedureResponse,
  CreateTreatmentPlanRequest,
  CreateTreatmentPlanResponse,
  GetTreatmentPlansQueryParams,
  TreatmentPlanListResponse,
  TreatmentPlanResponse,
  TreatmentPlansQueryOptions,
  UpdateProcedureRequest,
  UpdateProcedureResponse,
  UpdateTreatmentPlanRequest,
  UpdateTreatmentPlanResponse
} from './types';

const STALE_TIME = 1000 * 60 * 5;

function saveAllListQueries(
  queryClient: ReturnType<typeof useQueryClient>
): Map<string, TreatmentPlanListResponse> {
  const allListQueries = queryClient.getQueriesData<TreatmentPlanListResponse>({
    queryKey: treatmentPlansKeys.lists()
  });

  return new Map(
    allListQueries
      .filter(([, data]) => data !== undefined)
      .map(([key, data]) => [
        JSON.stringify(key),
        data as TreatmentPlanListResponse
      ])
  );
}

function updateLinkedInvoiceCache(
  queryClient: ReturnType<typeof useQueryClient>,
  treatmentPlanId: string,
  newEstimatedCost: number
): void {
  queryClient.setQueriesData<InvoiceListResponse>(
    { queryKey: invoicesKeys.lists() },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        data: old.data.map((invoice) => {
          if (invoice.treatmentPlanId !== treatmentPlanId) return invoice;
          const newBalance = newEstimatedCost - invoice.paidAmount;
          return {
            ...invoice,
            totalAmount: newEstimatedCost,
            balance: newBalance,
            updatedAt: new Date().toISOString()
          };
        })
      };
    }
  );
}

export const treatmentPlans = {
  useGetTreatmentPlans: (
    params?: GetTreatmentPlansQueryParams,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof getTreatmentPlansFn>>
    >
  ) => {
    return useQuery({
      queryKey: treatmentPlansKeys.list(params),
      queryFn: () => getTreatmentPlansFn(params),
      staleTime: STALE_TIME,
      ...options
    });
  },

  useGetTreatmentPlan: (
    treatmentPlanId: string,
    options?: TreatmentPlansQueryOptions<
      Awaited<ReturnType<typeof getTreatmentPlanFn>>
    >
  ) => {
    return useQuery({
      queryKey: treatmentPlansKeys.detail(treatmentPlanId),
      queryFn: () => getTreatmentPlanFn(treatmentPlanId),
      enabled: !!treatmentPlanId,
      staleTime: STALE_TIME,
      ...options
    });
  },

  useCreateTreatmentPlan: (
    options?: UseMutationOptions<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanRequest,
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      CreateTreatmentPlanResponse,
      Error,
      CreateTreatmentPlanRequest,
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.create,
      mutationFn: createTreatmentPlanFn,
      onMutate: async (variables) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Create optimistic treatment plan
        const optimisticPlan: TreatmentPlanListResponse['data'][number] = {
          id: crypto.randomUUID(),
          patientId: variables.patientId,
          dentistId: variables.dentistId,
          organizationId: '',
          title: variables.title,
          description: variables.description ?? null,
          toothNumber: variables.toothNumber ?? null,
          status: variables.status ?? 'pending',
          estimatedCost: variables.estimatedCost ?? 0,
          notes: variables.notes ?? null,
          totalPaid: 0,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };

        // Update all list caches optimistically (including meta.total)
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: [optimisticPlan, ...old.data],
              meta: {
                ...old.meta,
                total: old.meta.total + 1
              }
            };
          }
        );

        return { previousDetail: undefined, previousLists };
      },
      onError: (error, variables, onMutateResult, context) => {
        onErrorTreatmentPlan(queryClient, undefined, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledTreatmentPlan(queryClient);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateTreatmentPlan: (
    options?: UseMutationOptions<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdateTreatmentPlanResponse,
      Error,
      { treatmentPlanId: string; body: UpdateTreatmentPlanRequest },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.update,
      mutationFn: ({ treatmentPlanId, body }) =>
        updateTreatmentPlanFn(treatmentPlanId, body),
      onMutate: async ({ treatmentPlanId, body }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });

        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Update detail cache optimistically
        if (previousDetail) {
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            { ...previousDetail, ...body, updatedAt: new Date().toISOString() }
          );
        }

        // Update list caches optimistically
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? { ...item, ...body, updatedAt: new Date().toISOString() }
                  : item
              )
            };
          }
        );

        return { previousDetail, previousLists };
      },
      onError: (error, variables, onMutateResult, context) => {
        onErrorTreatmentPlan(
          queryClient,
          variables.treatmentPlanId,
          onMutateResult
        );
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledTreatmentPlan(queryClient, variables.treatmentPlanId);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteTreatmentPlan: (
    options?: UseMutationOptions<
      void,
      Error,
      string,
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<void, Error, string, TreatmentPlanOptimisticContext>({
      mutationKey: treatmentPlansKeys.delete,
      mutationFn: async (treatmentPlanId: string) => {
        await deleteTreatmentPlanFn(treatmentPlanId);
      },
      onMutate: async (treatmentPlanId) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });

        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );

        // Save ALL list queries BEFORE mutation
        const previousLists = saveAllListQueries(queryClient);

        // Remove from all list caches optimistically
        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.filter((item) => item.id !== treatmentPlanId),
              meta: {
                ...old.meta,
                total: Math.max(0, old.meta.total - 1)
              }
            };
          }
        );

        // Remove detail cache
        queryClient.removeQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });

        return { previousDetail, previousLists };
      },
      onError: (error, variables, onMutateResult, context) => {
        onErrorTreatmentPlan(queryClient, variables, onMutateResult);
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        onSettledTreatmentPlan(queryClient, variables);
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  // Procedures

  useAddProcedure: (
    options?: UseMutationOptions<
      AddProcedureResponse,
      Error,
      { treatmentPlanId: string; body: AddProcedureRequest },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      AddProcedureResponse,
      Error,
      { treatmentPlanId: string; body: AddProcedureRequest },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.addProcedure,
      mutationFn: ({ treatmentPlanId, body }) =>
        addProcedureFn(treatmentPlanId, body),
      onMutate: async ({ treatmentPlanId, body }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });

        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );

        const previousLists = saveAllListQueries(queryClient);
        const procedureCost = body.cost ?? 0;
        const newEstimatedCost =
          (previousDetail?.estimatedCost ?? 0) + procedureCost;

        if (previousDetail) {
          const optimisticProcedure = {
            id: crypto.randomUUID(),
            treatmentPlanId,
            name: body.name,
            description: body.description ?? null,
            toothNumber: body.toothNumber ?? null,
            status: body.status ?? 'pending',
            stepOrder:
              body.stepOrder ?? (previousDetail.procedures?.length ?? 0) + 1,
            cost: procedureCost,
            notes: body.notes ?? null,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          };

          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              estimatedCost: newEstimatedCost,
              procedures: [
                ...(previousDetail.procedures ?? []),
                optimisticProcedure
              ]
            }
          );
        }

        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? {
                      ...item,
                      estimatedCost: newEstimatedCost,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );

        updateLinkedInvoiceCache(
          queryClient,
          treatmentPlanId,
          newEstimatedCost
        );

        return { previousDetail, previousLists };
      },
      onError: (error, variables, onMutateResult, context) => {
        if (onMutateResult?.previousDetail) {
          queryClient.setQueryData(
            treatmentPlansKeys.detail(variables.treatmentPlanId),
            onMutateResult.previousDetail
          );
        }
        if (onMutateResult?.previousLists) {
          onMutateResult.previousLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
        queryClient.invalidateQueries({
          queryKey: dashboardKeys.popularTreatments()
        });
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useUpdateProcedure: (
    options?: UseMutationOptions<
      UpdateProcedureResponse,
      Error,
      {
        treatmentPlanId: string;
        procedureId: string;
        body: UpdateProcedureRequest;
      },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      UpdateProcedureResponse,
      Error,
      {
        treatmentPlanId: string;
        procedureId: string;
        body: UpdateProcedureRequest;
      },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.updateProcedure,
      mutationFn: ({ treatmentPlanId, procedureId, body }) =>
        updateProcedureFn(treatmentPlanId, procedureId, body),
      onMutate: async ({ treatmentPlanId, procedureId, body }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });

        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );

        const previousLists = saveAllListQueries(queryClient);
        let newEstimatedCost = previousDetail?.estimatedCost ?? 0;

        if (previousDetail?.procedures && body.cost !== undefined) {
          const oldProcedure = previousDetail.procedures.find(
            (p) => p.id === procedureId
          );
          const oldCost = oldProcedure?.cost ?? 0;
          const costDiff = body.cost - oldCost;
          newEstimatedCost = (previousDetail.estimatedCost ?? 0) + costDiff;

          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              estimatedCost: newEstimatedCost,
              procedures: previousDetail.procedures.map((proc) =>
                proc.id === procedureId
                  ? { ...proc, ...body, updatedAt: new Date().toISOString() }
                  : proc
              )
            }
          );
        } else if (previousDetail?.procedures) {
          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              procedures: previousDetail.procedures.map((proc) =>
                proc.id === procedureId
                  ? { ...proc, ...body, updatedAt: new Date().toISOString() }
                  : proc
              )
            }
          );
        }

        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? {
                      ...item,
                      estimatedCost: newEstimatedCost,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );

        updateLinkedInvoiceCache(
          queryClient,
          treatmentPlanId,
          newEstimatedCost
        );

        return { previousDetail, previousLists };
      },
      onError: (error, variables, onMutateResult, context) => {
        if (onMutateResult?.previousDetail) {
          queryClient.setQueryData(
            treatmentPlansKeys.detail(variables.treatmentPlanId),
            onMutateResult.previousDetail
          );
        }
        if (onMutateResult?.previousLists) {
          onMutateResult.previousLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
        queryClient.invalidateQueries({
          queryKey: dashboardKeys.popularTreatments()
        });
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  },

  useDeleteProcedure: (
    options?: UseMutationOptions<
      void,
      Error,
      { treatmentPlanId: string; procedureId: string },
      TreatmentPlanOptimisticContext
    >
  ) => {
    const queryClient = useQueryClient();

    return useMutation<
      void,
      Error,
      { treatmentPlanId: string; procedureId: string },
      TreatmentPlanOptimisticContext
    >({
      mutationKey: treatmentPlansKeys.deleteProcedure,
      mutationFn: async ({ treatmentPlanId, procedureId }) => {
        await deleteProcedureFn(treatmentPlanId, procedureId);
      },
      onMutate: async ({ treatmentPlanId, procedureId }) => {
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.detail(treatmentPlanId)
        });
        await queryClient.cancelQueries({
          queryKey: treatmentPlansKeys.lists()
        });

        const previousDetail = queryClient.getQueryData<TreatmentPlanResponse>(
          treatmentPlansKeys.detail(treatmentPlanId)
        );

        const previousLists = saveAllListQueries(queryClient);
        let newEstimatedCost = previousDetail?.estimatedCost ?? 0;

        if (previousDetail?.procedures) {
          const deletedProcedure = previousDetail.procedures.find(
            (p) => p.id === procedureId
          );
          const deletedCost = deletedProcedure?.cost ?? 0;
          newEstimatedCost = Math.max(
            0,
            (previousDetail.estimatedCost ?? 0) - deletedCost
          );

          queryClient.setQueryData<TreatmentPlanResponse>(
            treatmentPlansKeys.detail(treatmentPlanId),
            {
              ...previousDetail,
              estimatedCost: newEstimatedCost,
              procedures: previousDetail.procedures.filter(
                (proc) => proc.id !== procedureId
              )
            }
          );
        }

        queryClient.setQueriesData<TreatmentPlanListResponse>(
          { queryKey: treatmentPlansKeys.lists() },
          (old) => {
            if (!old) return old;
            return {
              ...old,
              data: old.data.map((item) =>
                item.id === treatmentPlanId
                  ? {
                      ...item,
                      estimatedCost: newEstimatedCost,
                      updatedAt: new Date().toISOString()
                    }
                  : item
              )
            };
          }
        );

        updateLinkedInvoiceCache(
          queryClient,
          treatmentPlanId,
          newEstimatedCost
        );

        return { previousDetail, previousLists };
      },
      onError: (error, variables, onMutateResult, context) => {
        if (onMutateResult?.previousDetail) {
          queryClient.setQueryData(
            treatmentPlansKeys.detail(variables.treatmentPlanId),
            onMutateResult.previousDetail
          );
        }
        if (onMutateResult?.previousLists) {
          onMutateResult.previousLists.forEach((data, key) => {
            queryClient.setQueryData(JSON.parse(key), data);
          });
        }
        options?.onError?.(error, variables, onMutateResult, context);
      },
      onSettled: (data, error, variables, onMutateResult, context) => {
        queryClient.invalidateQueries({
          queryKey: treatmentPlansKeys.detail(variables.treatmentPlanId)
        });
        queryClient.invalidateQueries({ queryKey: treatmentPlansKeys.all });
        queryClient.invalidateQueries({ queryKey: invoicesKeys.all });
        queryClient.invalidateQueries({ queryKey: dashboardKeys.stats() });
        queryClient.invalidateQueries({
          queryKey: dashboardKeys.popularTreatments()
        });
        options?.onSettled?.(data, error, variables, onMutateResult, context);
      },
      onSuccess: (data, variables, onMutateResult, context) => {
        options?.onSuccess?.(data, variables, onMutateResult, context);
      }
    });
  }
};
