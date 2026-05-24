/** IDs for FE `WARMUP_QUERY_REF_REGISTRY` — keep in sync with query-ref-registry.ts */
export const WARMUP_QUERY_REFS = [
  "accountDeletion:getEligibleOwners", "adminUsers:list", "allergies:list",
  "branches:list", "branches:listPage", "clinicMembers:list",
  "clinicOverview:getDentistInformation", "clinicOverview:getFinancialSummary",
  "clinicOverview:listFinancialExpenses", "dashboard:getCashFlow",
  "dashboard:getKpiStats", "dashboard:getPopularTreatments", "dashboard:getSalesStats",
  "dashboard:getStockOverviewForActiveClinic", "dashboard:getTodayVisits",
  "dashboard:listPatients", "dentists:summary", "exports:list", "families:list",
  "invoices:listDetailedPage", "medicines:list", "medicines:listSuggestions",
  "patients:getSummary", "patients:list", "savedFilters:list",
  "settings:getBackendVersion", "stockItems:listPageForActiveClinic",
  "subscriptions:getForActiveClinic", "subscriptions:getPlans", "treasury:getSummary",
  "treatments:listPage", "visits:listDetailed",
] as const;

export type WarmupQueryRef = (typeof WARMUP_QUERY_REFS)[number];
