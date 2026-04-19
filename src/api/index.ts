import { accountDeletion } from './account-deletion/index';
import { allergies } from './allergies/index';
import { auth } from './auth/index';
import { branches } from './branches/index';
import { bugReports } from './bug-reports/index';
import { clinicMembers } from './clinic-members/index';
import { clinicRoles } from './clinic-roles/index';
import { clinicSetup } from './clinic-setup/index';
import { clinics } from './clinics/index';
import { dashboard } from './dashboard/index';
import { dentists } from './dentists/index';
import { invitations } from './invitations/index';
import { expenses } from './expenses/index';
import { exportsApi } from './exports/index';
import { families } from './families/index';
import { health } from './health/index';
import { invoices } from './invoices/index';
import { notifications } from './notifications/index';
import { patientAttachments } from './patient-attachments/index';
import { patients } from './patients/index';
import { permissions } from './permissions/index';
import { prescriptionTemplates } from './prescription-templates/index';
import { prescriptions } from './prescriptions/index';
import { savedFilters } from './saved-filters/index';
import { superAdmin } from './super-admin/index';
import { stock } from './stock/index';
import { subscriptions } from './subscriptions/index';
import { treasury } from './treasury/index';
import { treatmentPlans } from './treatment-plans/index';
import { treatments } from './treatments/index';
import { uploads } from './uploads/index';
import { userPreferences } from './user-preferences/index';
import { users } from './users/index';
import { visits } from './visits/index';
import { waitlist } from './waitlist/index';

export const api = {
  accountDeletion,
  allergies,
  auth,
  branches,
  bugReports,
  clinicMembers,
  clinicRoles,
  clinicSetup,
  clinics,
  dashboard,
  dentists,
  expenses,
  exports: exportsApi,
  families,
  health,
  invitations,
  invoices,
  notifications,
  patientAttachments,
  patients,
  permissions,
  prescriptionTemplates,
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
  userPreferences,
  users,
  waitlist
};

export {
  apiClient,
  isLoggingOut,
  resetUnauthorizedRedirectState,
  setLoggingOutGlobal
} from './openapi-instance';
export { isPermissionError } from './api-errors';
