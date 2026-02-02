import { apiClient } from '@/api/openapi-instance';

import type { DetailedHealthResponse, HealthResponse } from './types';

export const functions = {
  getHealth: async () => {
    const response = await apiClient.GET('/api/v1/health');

    if (response.data === undefined) {
      throw new Error('No data returned from get health');
    }

    return response.data as HealthResponse;
  },

  getDetailedHealth: async () => {
    const response = await apiClient.GET('/api/v1/health/detailed');

    if (response.data === undefined) {
      throw new Error('No data returned from get detailed health');
    }

    return response.data as DetailedHealthResponse;
  }
};

export const getHealthFn = functions.getHealth;
export const getDetailedHealthFn = functions.getDetailedHealth;
