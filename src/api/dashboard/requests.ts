import { apiClient } from '@/api/openapi-instance';

export async function getDashboardStatsFn() {
  const response = await apiClient.GET('/api/v1/dashboard/stats');

  if (response.data === undefined) {
    throw new Error('No data returned from get dashboard stats');
  }

  return response.data;
}

export async function getPopularTreatmentsFn() {
  const response = await apiClient.GET('/api/v1/dashboard/popular-treatments');

  if (response.data === undefined) {
    throw new Error('No data returned from get popular treatments');
  }

  return response.data;
}

export async function getVisitorStatsFn(days: number = 90) {
  const response = await apiClient.GET('/api/v1/dashboard/visitor-stats', {
    params: { query: { days } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get visitor stats');
  }

  return response.data;
}

export async function getCashFlowFn(period: 'weekly' | 'monthly' = 'weekly') {
  const response = await apiClient.GET('/api/v1/dashboard/cash-flow', {
    params: { query: { period } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get cash flow');
  }

  return response.data;
}

export async function getSalesStatsFn() {
  const response = await apiClient.GET('/api/v1/dashboard/sales-stats');

  if (response.data === undefined) {
    throw new Error('No data returned from get sales stats');
  }

  return response.data;
}
