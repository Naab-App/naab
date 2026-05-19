import { api } from "../../_generated/api";
import type { Id } from "../../_generated/dataModel";
import type { FunctionReturnType } from "convex/server";
import {
  buildAdminUsersListParams,
  buildAdminUsersSourceListParams,
  buildAllergyListParams,
  buildBranchListParams,
  buildBranchSourceListParams,
  buildFamilyListParams,
  buildFamilySourceListParams,
  buildInvoiceListParams,
  buildMedicineListParams,
  buildPatientListParams,
  buildPatientSourceListParams,
  buildReportListParams,
  buildStaffListParams,
  buildStockListParams,
  buildStockSourceListParams,
  buildTreatmentListParams,
  buildTreatmentSourceListParams,
  getDashboardCashFlowParams,
  getDashboardTodayVisitsParams,
  getSalesStatsQueryParams,
  getVisitRangeForSearch,
  resolveStockBranchScope,
} from "./defaults";
import type { AppWarmupPath } from "./paths";
import { WARMUP_PATH_SAVED_FILTER_FEATURE } from "./paths";
import { WARMUP_QUERY_REF } from "./refs";
import type { WarmupClientHints, WarmupEntry } from "./types";
import { runWarmupQuery, type WarmupQueryRunner } from "./runner";

async function warmSavedFiltersForFeature(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  feature: string,
): Promise<void> {
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.savedFiltersList,
    api.savedFilters.list,
    { feature },
  );
}

async function collectDashboardStockOverviewArgs(
  runner: WarmupQueryRunner,
  hints?: WarmupClientHints,
): Promise<{ branchId?: string }> {
  try {
    const branchList = (await runner.runQuery(api.branches.listPage, {
      isActive: true,
    })) as FunctionReturnType<typeof api.branches.listPage>;
    const branches = branchList?.data ?? [];
    const branchScope = resolveStockBranchScope(branches, hints);
    if (branchScope) {
      return { branchId: branchScope };
    }
  } catch {
    return {};
  }

  return {};
}

async function collectDashboardEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  hints?: WarmupClientHints,
): Promise<void> {
  const nowMs = Date.now();
  const timezoneOffsetMinutes =
    hints?.timezoneOffsetMinutes ?? new Date(nowMs).getTimezoneOffset();
  const stockOverviewArgs = await collectDashboardStockOverviewArgs(
    runner,
    hints,
  );

  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.dashboardKpiStats,
    api.dashboard.getKpiStats,
    {},
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.dashboardCashFlow,
    api.dashboard.getCashFlow,
    getDashboardCashFlowParams(nowMs),
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.dashboardPopularTreatments,
    api.dashboard.getPopularTreatments,
    {},
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.dashboardStockOverview,
    api.dashboard.getStockOverviewForActiveClinic,
    stockOverviewArgs,
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.dashboardTodayVisits,
    api.dashboard.getTodayVisits,
    getDashboardTodayVisitsParams(nowMs, hints),
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.dashboardPatients,
    api.dashboard.listPatients,
    {},
  );
}

async function collectStockEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  hints?: WarmupClientHints,
): Promise<void> {
  const branchListArgs = { isActive: true };
  const branchList = (await runner.runQuery(
    api.branches.listPage,
    branchListArgs,
  )) as FunctionReturnType<typeof api.branches.listPage>;
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.branchesListPage,
    api.branches.listPage,
    branchListArgs,
  );

  const branches = branchList?.data ?? [];
  const branchScope = resolveStockBranchScope(branches, hints);
  const stockListArgs = buildStockListParams(branchScope);

  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.stockItemsListPageForActiveClinic,
    api.stockItems.listPageForActiveClinic,
    stockListArgs,
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.stockItemsListPageForActiveClinic,
    api.stockItems.listPageForActiveClinic,
    buildStockSourceListParams(branchScope),
  );
}

async function collectSettingsEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
): Promise<void> {
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.settingsBackendVersion,
    api.settings.getBackendVersion,
    {},
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.branchesList,
    api.branches.list,
    { includeInactive: true },
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.accountDeletionEligibleOwners,
    api.accountDeletion.getEligibleOwners,
    {},
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.subscriptionsForActiveClinic,
    api.subscriptions.getForActiveClinic,
    {},
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.subscriptionsPlans,
    api.subscriptions.getPlans,
    {},
  );
}

async function collectMedicineEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  clinicId: Id<"clinics">,
): Promise<void> {
  const listArgs = buildMedicineListParams(clinicId);
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.medicinesList,
    api.medicines.list,
    listArgs,
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.medicinesList,
    api.medicines.list,
    { clinicId },
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.medicinesListSuggestions,
    api.medicines.listSuggestions,
    { clinicId },
  );
}

async function collectAllergyEntries(
  runner: WarmupQueryRunner,
  entries: WarmupEntry[],
  clinicId: Id<"clinics">,
): Promise<void> {
  const listArgs = buildAllergyListParams(clinicId);
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.allergiesList,
    api.allergies.list,
    listArgs,
  );
  await runWarmupQuery(
    runner,
    entries,
    WARMUP_QUERY_REF.allergiesList,
    api.allergies.list,
    { clinicId },
  );
}

export async function collectAppWarmupEntriesForPath(
  runner: WarmupQueryRunner,
  clinicId: Id<"clinics">,
  path: AppWarmupPath,
  hints?: WarmupClientHints,
): Promise<WarmupEntry[]> {
  const entries: WarmupEntry[] = [];
  const nowMs = Date.now();
  const timezoneOffsetMinutes =
    hints?.timezoneOffsetMinutes ?? new Date(nowMs).getTimezoneOffset();

  switch (path) {
    case "/":
    case "/dashboard":
      await collectDashboardEntries(runner, entries, hints);
      break;
    case "/patients": {
      const listArgs = buildPatientListParams(nowMs);
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.patientsList,
        api.patients.list,
        listArgs,
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.patientsList,
        api.patients.list,
        buildPatientSourceListParams(nowMs),
      );
      break;
    }
    case "/reservations": {
      const visitRange = getVisitRangeForSearch(nowMs);
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.visitsListDetailed,
        api.visits.listDetailed,
        visitRange,
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.dentistsSummary,
        api.dentists.summary,
        { page: 1, limit: 200 },
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.patientsList,
        api.patients.list,
        { page: 1, limit: 500 },
      );
      break;
    }
    case "/sales": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.invoicesListDetailedPage,
        api.invoices.listDetailedPage,
        buildInvoiceListParams(),
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.invoicesListDetailedPage,
        api.invoices.listDetailedPage,
        { limit: 1 },
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.dashboardSalesStats,
        api.dashboard.getSalesStats,
        getSalesStatsQueryParams(nowMs, timezoneOffsetMinutes),
      );
      break;
    }
    case "/stock":
      await collectStockEntries(runner, entries, hints);
      break;
    case "/stock/new":
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.branchesListPage,
        api.branches.listPage,
        {},
      );
      break;
    case "/families": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.familiesList,
        api.families.list,
        buildFamilyListParams(),
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.familiesList,
        api.families.list,
        buildFamilySourceListParams(),
      );
      break;
    }
    case "/branches": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.branchesListPage,
        api.branches.listPage,
        buildBranchListParams(),
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.branchesListPage,
        api.branches.listPage,
        buildBranchSourceListParams(),
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.branchesList,
        api.branches.list,
        { includeInactive: true },
      );
      break;
    }
    case "/schedule": {
      const visitRange = getVisitRangeForSearch(nowMs);
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.branchesListPage,
        api.branches.listPage,
        { isActive: true },
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.visitsListDetailed,
        api.visits.listDetailed,
        visitRange,
      );
      break;
    }
    case "/staff": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.clinicMembersList,
        api.clinicMembers.list,
        buildStaffListParams(),
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.clinicMembersList,
        api.clinicMembers.list,
        {},
      );
      break;
    }
    case "/clinic": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.clinicOverviewDentistInformation,
        api.clinicOverview.getDentistInformation,
        {},
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.clinicOverviewFinancialSummary,
        api.clinicOverview.getFinancialSummary,
        {},
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.clinicOverviewFinancialExpenses,
        api.clinicOverview.listFinancialExpenses,
        { limit: 1 },
      );
      break;
    }
    case "/treasury": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.treasurySummary,
        api.treasury.getSummary,
        {},
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.treasurySummary,
        api.treasury.getSummary,
        {},
      );
      break;
    }
    case "/reports": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.exportsList,
        api.exports.list,
        buildReportListParams(),
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.exportsList,
        api.exports.list,
        { limit: 1 },
      );
      break;
    }
    case "/treatments": {
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.treatmentsListPage,
        api.treatments.listPage,
        buildTreatmentListParams(),
      );
      await runWarmupQuery(
        runner,
        entries,
        WARMUP_QUERY_REF.treatmentsListPage,
        api.treatments.listPage,
        buildTreatmentSourceListParams(),
      );
      break;
    }
    case "/medicines":
      await collectMedicineEntries(runner, entries, clinicId);
      break;
    case "/allergies":
      await collectAllergyEntries(runner, entries, clinicId);
      break;
    case "/settings":
      await collectSettingsEntries(runner, entries);
      break;
    case "/profile":
      break;
    default:
      break;
  }

  const savedFilterFeature = WARMUP_PATH_SAVED_FILTER_FEATURE[path];
  if (savedFilterFeature) {
    try {
      await warmSavedFiltersForFeature(runner, entries, savedFilterFeature);
    } catch {
      // Nested runQuery can fail in some contexts; table data warmup still applies.
    }
  }

  return entries;
}
