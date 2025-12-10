import { authClient } from './auth';
import { clinics } from './clinics/hooks';

export const apiRequest = {
  auth: authClient,
  clinics
};
