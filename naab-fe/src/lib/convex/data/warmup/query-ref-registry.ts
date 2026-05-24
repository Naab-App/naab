import { api as convexApi } from '@/lib/convex/api';
import type { FunctionReference } from 'convex/server';

type WarmupQueryReference = FunctionReference<'query'>;

/** Maps BE `WARMUP_QUERY_REF` strings to Convex query functions for cache hydration. */
export const WARMUP_QUERY_REF_REGISTRY: Record<string, WarmupQueryReference> = {
  'dashboard:getKpiStats': convexApi.dashboard.getKpiStats,
  'dashboard:getCashFlow': convexApi.dashboard.getCashFlow,
  'dashboard:getPopularTreatments': convexApi.dashboard.getPopularTreatments,
  'dashboard:getStockOverviewForActiveClinic':
    convexApi.dashboard.getStockOverviewForActiveClinic,
  'dashboard:getTodayVisits': convexApi.dashboard.getTodayVisits,
  'dashboard:listPatients': convexApi.dashboard.listPatients,
  'patients:list': convexApi.patients.list,
  'patients:getSummary': convexApi.patients.getSummary,
  'visits:listDetailed': convexApi.visits.listDetailed,
  'dentists:summary': convexApi.dentists.summary,
  'invoices:listDetailedPage': convexApi.invoices.listDetailedPage,
  'dashboard:getSalesStats': convexApi.dashboard.getSalesStats,
  'branches:listPage': convexApi.branches.listPage,
  'stockItems:listPageForActiveClinic':
    convexApi.stockItems.listPageForActiveClinic,
  'families:list': convexApi.families.list,
  'clinicMembers:list': convexApi.clinicMembers.list,
  'clinicOverview:getDentistInformation':
    convexApi.clinicOverview.getDentistInformation,
  'clinicOverview:getFinancialSummary':
    convexApi.clinicOverview.getFinancialSummary,
  'clinicOverview:listFinancialExpenses':
    convexApi.clinicOverview.listFinancialExpenses,
  'treasury:getSummary': convexApi.treasury.getSummary,
  'exports:list': convexApi.exports.list,
  'treatments:listPage': convexApi.treatments.listPage,
  'medicines:list': convexApi.medicines.list,
  'medicines:listSuggestions': convexApi.medicines.listSuggestions,
  'allergies:list': convexApi.allergies.list,
  'settings:getBackendVersion': convexApi.settings.getBackendVersion,
  'branches:list': convexApi.branches.list,
  'accountDeletion:getEligibleOwners':
    convexApi.accountDeletion.getEligibleOwners,
  'subscriptions:getForActiveClinic':
    convexApi.subscriptions.getForActiveClinic,
  'subscriptions:getPlans': convexApi.subscriptions.getPlans,
  'adminUsers:list': convexApi.adminUsers.list,
  'savedFilters:list': convexApi.savedFilters.list,
  'clinics:listForSelection': convexApi.clinics.listForSelection,
  'clinics:getActive': convexApi.clinics.getActive,
  'notifications:listMine': convexApi.notifications.listMine,
  'notifications:getUnreadCount': convexApi.notifications.getUnreadCount
};
