import { apiClient } from '@/api/openapi-instance';
import { getVisitsByDateRangeFn } from '@/api/visits/requests';
import { appEnv } from '@/config/env';

import type {
  DashboardInitResponse,
  DashboardStockOverviewResponse
} from './types';

const API_BASE_URL = appEnv.VITE_API_BASE_URL;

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
  const response = await fetch(
    `${API_BASE_URL}/api/v1/dashboard/stock-overview`,
    {
      method: 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' }
    }
  );

  if (!response.ok) {
    throw new Error('Failed to get stock overview');
  }

  return response.json() as Promise<DashboardStockOverviewResponse>;
}

async function getDashboardInitFn(): Promise<DashboardInitResponse> {
  const response = await fetch(`${API_BASE_URL}/api/v1/dashboard/init`, {
    method: 'GET',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' }
  });

  if (!response.ok) {
    throw new Error('Failed to get dashboard init data');
  }

  return response.json() as Promise<DashboardInitResponse>;
}

async function getDentistPatientCountFn(dentistId: string): Promise<number> {
  const response = await getVisitsByDateRangeFn({
    start: '1970-01-01',
    end: '2099-12-31',
    dentistId
  });
  const uniquePatientIds = new Set(
    response.data.map((visit) => visit.patientId)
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
