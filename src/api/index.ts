import { accountDeletion } from './account-deletion/index';
import { allergies } from './allergies/index';
import { auth } from './auth/index';
import { branches } from './branches/index';
import { clinicSetup } from './clinic-setup/index';
import { clinics } from './clinics/index';
import { dashboard } from './dashboard/index';
import { dentists } from './dentists/index';
import { expenses } from './expenses/index';
import { families } from './families/index';
import { invitations } from './invitations/index';
import { invoices } from './invoices/index';
import { patientAttachments } from './patient-attachments/index';
import { patients } from './patients/index';
import { permissions } from './permissions/index';
import { prescriptions } from './prescriptions/index';
import { savedFilters } from './saved-filters/index';
import { stock } from './stock/index';
import { subscriptions } from './subscriptions/index';
import { superAdmin } from './super-admin/index';
import { treasury } from './treasury/index';
import { treatmentPlans } from './treatment-plans/index';
import { treatments } from './treatments/index';
import { uploads } from './uploads/index';
import { users } from './users/index';
import { visits } from './visits/index';

export const api = {
  accountDeletion,
  allergies,
  auth,
  branches,
  clinicSetup,
  clinics,
  dashboard,
  dentists,
  expenses,
  families,
  invitations,
  invoices,
  patientAttachments,
  patients,
  permissions,
  prescriptions,
  savedFilters,
  stock,
  superAdmin,
  subscriptions,
  treatments,
  treatmentPlans,
  visits,
  treasury,
  uploads,
  users
};

export {
  apiClient,
  isLoggingOut,
  resetUnauthorizedRedirectState,
  setLoggingOutGlobal
} from './openapi-instance';
export { isPermissionError } from './api-errors';
