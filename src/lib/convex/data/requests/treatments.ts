import { api as convexApi } from '@/lib/convex/api';
import type {
  CreateTreatmentRequest,
  CreateTreatmentResponse,
  GetTreatmentsQueryParams,
  GetTreatmentsSummaryQueryParams,
  TreatmentListResponse,
  TreatmentResponse,
  TreatmentSummaryListResponse,
  UpdateTreatmentRequest,
  UpdateTreatmentResponse
} from '@/lib/convex/api';
import { castConvexArgs } from '@/lib/convex/cast-convex-args';
import { convexClient } from '@/lib/convex/client';
import type { FunctionArgs } from 'convex/server';

function requireConvexClient() {
  if (!convexClient) {
    throw new Error('Convex client is not configured');
  }

  return convexClient;
}

function normalizeTreatmentPrice(value: number | string): number {
  const normalized = typeof value === 'number' ? value : Number(value);

  if (!Number.isFinite(normalized) || normalized < 0) {
    throw new Error('Invalid treatment price');
  }

  return normalized;
}

export function toConvexTreatmentListArgs(params?: GetTreatmentsQueryParams) {
  if (!params) {
    return {};
  }

  return {
    page: params.page,
    limit: params.limit,
    search: params.search,
    filter: params.filter,
    isActive: params.isActive,
    sortBy: params.sortBy,
    sortOrder: params.sortOrder
  };
}

export function toConvexTreatmentSummaryArgs(
  params?: GetTreatmentsSummaryQueryParams
) {
  if (!params) {
    return {};
  }

  return {
    search: params.search,
    isActive: params.isActive
  };
}

export function toConvexCreateTreatmentBody(body: CreateTreatmentRequest) {
  return {
    name: body.name,
    code: body.code ?? undefined,
    description: body.description ?? undefined,
    price: normalizeTreatmentPrice(body.price),
    color: body.color ?? undefined,
    sortOrder: body.sortOrder,
    isActive: body.isActive
  };
}

export function toConvexUpdateTreatmentBody(body: UpdateTreatmentRequest) {
  return {
    ...(Object.prototype.hasOwnProperty.call(body, 'name')
      ? { name: body.name }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'code')
      ? { code: body.code ?? null }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'description')
      ? { description: body.description ?? null }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'price') &&
    body.price !== undefined
      ? { price: normalizeTreatmentPrice(body.price) }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'color')
      ? { color: body.color ?? null }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'sortOrder')
      ? { sortOrder: body.sortOrder }
      : {}),
    ...(Object.prototype.hasOwnProperty.call(body, 'isActive')
      ? { isActive: body.isActive }
      : {})
  };
}

async function getTreatmentsFn(
  params?: GetTreatmentsQueryParams
): Promise<TreatmentListResponse> {
  return (await requireConvexClient().query(
    convexApi.treatments.listPage,
    castConvexArgs<FunctionArgs<typeof convexApi.treatments.listPage>>(
      toConvexTreatmentListArgs(params)
    )
  )) as TreatmentListResponse;
}

async function getTreatmentsSummaryFn(
  params?: GetTreatmentsSummaryQueryParams
): Promise<TreatmentSummaryListResponse> {
  return (await requireConvexClient().query(
    convexApi.treatments.summary,
    castConvexArgs<FunctionArgs<typeof convexApi.treatments.summary>>(
      toConvexTreatmentSummaryArgs(params)
    )
  )) as TreatmentSummaryListResponse;
}

async function getTreatmentFn(treatmentId: string): Promise<TreatmentResponse> {
  return (await requireConvexClient().query(
    convexApi.treatments.get,
    castConvexArgs<FunctionArgs<typeof convexApi.treatments.get>>({
      treatmentId
    })
  )) as TreatmentResponse;
}

async function createTreatmentFn(body: CreateTreatmentRequest) {
  return (await requireConvexClient().mutation(
    convexApi.treatments.create,
    castConvexArgs<FunctionArgs<typeof convexApi.treatments.create>>({
      ...toConvexCreateTreatmentBody(body)
    })
  )) as CreateTreatmentResponse;
}

async function updateTreatmentFn(
  treatmentId: string,
  body: UpdateTreatmentRequest
) {
  return (await requireConvexClient().mutation(
    convexApi.treatments.update,
    castConvexArgs<FunctionArgs<typeof convexApi.treatments.update>>({
      treatmentId,
      ...toConvexUpdateTreatmentBody(body)
    })
  )) as UpdateTreatmentResponse;
}

export const functions = {
  getTreatments: getTreatmentsFn,
  getTreatmentsSummary: getTreatmentsSummaryFn,
  getTreatment: getTreatmentFn,
  createTreatment: createTreatmentFn,
  updateTreatment: updateTreatmentFn
};

export {
  getTreatmentsFn,
  getTreatmentsSummaryFn,
  getTreatmentFn,
  createTreatmentFn,
  updateTreatmentFn
};
