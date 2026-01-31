import { accountDeletion } from './account-deletion';
import { appointments } from './appointments';
import { authClient } from './auth';
import { branches } from './branches';
import { clinics } from './clinics';
import { dashboard } from './dashboard';
import { dentists } from './dentists';
import { expenses } from './expenses';
import { health } from './health';
import { invoices } from './invoices';
import { notifications } from './notifications';
import { patientAttachments } from './patient-attachments';
import { patients } from './patients';
import { permissions } from './permissions';
import { stock } from './stock';
import { subscriptions } from './subscriptions';
import { treasury } from './treasury';
import { treatmentPlans } from './treatment-plans';
import { uploads } from './uploads';
import { userPreferences } from './user-preferences';
import { users } from './users';

export const api = {
  accountDeletion,
  appointments,
  auth: authClient,
  branches,
  clinics,
  dashboard,
  dentists,
  expenses,
  health,
  invoices,
  notifications,
  patientAttachments,
  patients,
  permissions,
  stock,
  subscriptions,
  treatmentPlans,
  treasury,
  uploads,
  userPreferences,
  users
};

export * from './account-deletion';
export * from './appointments';
export * from './auth';
export * from './branches';
export * from './clinics';
export * from './dashboard';
export * from './dentists';
export * from './expenses';
export * from './health';
export * from './invoices';
export * from './notifications';
export * from './patient-attachments';
export * from './patients';
export * from './permissions';
export * from './stock';
export * from './subscriptions';
export * from './treatment-plans';
export * from './treasury';
export * from './uploads';
export * from './user-preferences';
export * from './users';
export { apiClient } from './openapi-instance';
