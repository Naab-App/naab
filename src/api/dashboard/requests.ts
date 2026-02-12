import { apiClient } from '@/api/openapi-instance';
import { getVisitsFn } from '@/api/visits/requests';

import type {
  DashboardInitResponse,
  DashboardStockOverviewResponse
} from './types';

async function getDashboardStatsFn() {
  const response = await apiClient.GET('/api/v1/dashboard/stats');

  if (response.data === undefined) {
    throw new Error('No data returned from get dashboard stats');
  }

  return response.data;
}

async function getPopularTreatmentsFn() {
  const response = await apiClient.GET('/api/v1/dashboard/popular-treatments');

  if (response.data === undefined) {
    throw new Error('No data returned from get popular treatments');
  }

  return response.data;
}

async function getVisitorStatsFn(days: number = 90) {
  const response = await apiClient.GET('/api/v1/dashboard/visitor-stats', {
    params: { query: { days } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get visitor stats');
  }

  return response.data;
}

async function getCashFlowFn(period: 'weekly' | 'monthly' = 'weekly') {
  const response = await apiClient.GET('/api/v1/dashboard/cash-flow', {
    params: { query: { period } }
  });

  if (response.data === undefined) {
    throw new Error('No data returned from get cash flow');
  }

  return response.data;
}

async function getSalesStatsFn() {
  const response = await apiClient.GET('/api/v1/dashboard/sales-stats');

  if (response.data === undefined) {
    throw new Error('No data returned from get sales stats');
  }

  return response.data;
}

async function getStockOverviewFn(): Promise<DashboardStockOverviewResponse> {
  const response = await apiClient.GET('/api/v1/dashboard/stock-overview');

  if (response.data === undefined) {
    throw new Error('No data returned from get stock overview');
  }

  return response.data as DashboardStockOverviewResponse;
}

async function getDashboardInitFn(): Promise<DashboardInitResponse> {
  const response = await apiClient.GET('/api/v1/dashboard/init');

  if (response.data === undefined) {
    throw new Error('No data returned from get dashboard init data');
  }

  return response.data as DashboardInitResponse;
}

async function getDentistPatientCountFn(dentistId: string): Promise<number> {
  const response = await getVisitsFn({
    start: '1970-01-01',
    end: '2099-12-31',
    dentistId
  });
  const uniquePatientIds = new Set(
    response.data.map((visit: { patientId: string }) => visit.patientId)
  );
  return uniquePatientIds.size;
}

export const functions = {
  getDashboardStats: getDashboardStatsFn,
  getPopularTreatments: getPopularTreatmentsFn,
  getVisitorStats: getVisitorStatsFn,
  getCashFlow: getCashFlowFn,
  getSalesStats: getSalesStatsFn,
  getStockOverview: getStockOverviewFn,
  getDashboardInit: getDashboardInitFn,
  getDentistPatientCount: getDentistPatientCountFn
};

export {
  getDashboardStatsFn,
  getPopularTreatmentsFn,
  getVisitorStatsFn,
  getCashFlowFn,
  getSalesStatsFn,
  getStockOverviewFn,
  getDashboardInitFn,
  getDentistPatientCountFn
};
