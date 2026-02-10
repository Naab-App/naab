import { accountDeletion } from './account-deletion';
import { allergies } from './allergies';
import { auth } from './auth';
import { branches } from './branches';
import { clinics } from './clinics';
import { dashboard } from './dashboard';
import { dentists } from './dentists';
import { expenses } from './expenses';
import { exportsApi } from './exports';
import { health } from './health';
import { invoices } from './invoices';
import { notifications } from './notifications';
import { patientAttachments } from './patient-attachments';
import { patients } from './patients';
import { permissions } from './permissions';
import { stock } from './stock';
import { subscriptions } from './subscriptions';
import { treasury } from './treasury';
import { treatments } from './treatments';
import { uploads } from './uploads';
import { userPreferences } from './user-preferences';
import { users } from './users';
import { visits } from './visits';

export const api = {
  accountDeletion,
  allergies,
  auth,
  branches,
  clinics,
  dashboard,
  dentists,
  expenses,
  exports: exportsApi,
  health,
  invoices,
  notifications,
  patientAttachments,
  patients,
  permissions,
  stock,
  subscriptions,
  treatments,
  visits,
  treasury,
  uploads,
  userPreferences,
  users
};

export { apiClient } from './openapi-instance';
